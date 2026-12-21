#requires -Version 7.2
# Requires the existing Windows demo credentials. -ExerciseWrites retains one new open year.
[CmdletBinding()]
param(
    [switch]$ExerciseWrites,
    [string]$CopyPasswordFor
)
$ErrorActionPreference = 'Stop'
$base = 'https://localhost:7037/api/v1'
$directory = Join-Path $env:LOCALAPPDATA 'ErpSystem/AccountingAcceptance'
$transitions = [ordered]@{ Open = 'open'; BeginClosing = 'begin-closing'; Close = 'close'; Lock = 'lock'; Reopen = 'reopen' }
$actions = @('Create', 'Edit', 'Archive', 'Restore') + @($transitions.Keys) + 'SetCurrent'
$accounts = @('Full', 'View', 'Denied', 'ReadOnly', 'Archive', 'Restore', 'SetCurrent') + @($transitions.Keys)
$sessions = @{}

function Get-FixtureCredential([string]$account) {
    $name = "FY-$($account.ToUpperInvariant())"
    $credential = Import-Clixml -LiteralPath (Join-Path $directory "$name.xml")
    if ($credential.UserName -cne $name) { throw 'Unexpected fixture credential.' }
    return $credential
}

if (!$IsWindows) { throw 'The demo uses Windows-protected credentials.' }
if ($CopyPasswordFor) {
    $account = $CopyPasswordFor -replace '^FY-', ''
    if ($accounts -notcontains $account) { throw 'Unknown fixture account.' }
    Set-Clipboard -Value (Get-FixtureCredential $account).GetNetworkCredential().Password
    Write-Host "Copied FY-$($account.ToUpperInvariant()) password. Clear the clipboard after use."
    return
}

function Assert-Fixture([bool]$valid, [string]$label) {
    if (!$valid) { throw "Failed check: $label" }
}

function Invoke-FixtureRequest($session, $method, $path, $body = $null, [int[]]$expected = @(200)) {
    $options = @{
        Uri = "$base/$path"
        Method = $method
        MaximumRedirection = 0
        SkipHttpErrorCheck = $true
        TimeoutSec = 45
        Verbose = $false
    }
    if ($session) { $options.Headers = @{ Authorization = "Bearer $($session.token)" } }
    if ($null -ne $body) {
        $options.ContentType = 'application/json'
        $options.Body = $body | ConvertTo-Json -Compress
    }
    for ($attempt = 0; $attempt -lt 3; $attempt++) {
        $response = Invoke-WebRequest @options
        if ($response.StatusCode -ne 429) { break }
        Write-Host 'Rate limit reached. Waiting for the next window.'
        Start-Sleep -Seconds 62
    }
    if ($response.StatusCode -notin $expected) {
        throw "$method $path returned $($response.StatusCode), expected $expected. Trace $($response.Headers['x-correlation-id'])"
    }
    if ($response.StatusCode -eq 200 -or $response.StatusCode -eq 201) {
        return $response.Content | ConvertFrom-Json
    }
}

function Get-FixtureSession($account, $company = 'FY-QA-A') {
    $credential = Get-FixtureCredential $account
    $login = Invoke-FixtureRequest $null POST 'Auth/Login' @{
        userName = $credential.UserName
        password = $credential.GetNetworkCredential().Password
    }
    if ($login.requiresCompanySelection) {
        $target = @($login.companies | Where-Object companyCode -eq $company)
        Assert-Fixture ($account -eq 'Full' -and $target.Count -eq 1) 'company challenge'
        $login = Invoke-FixtureRequest $null POST 'Auth/SelectCompany' @{
            companySelectionToken = $login.companySelectionToken
            companyId = $target[0].id
        }
    }
    $sessions[$account] = $login
    $info = Invoke-FixtureRequest $login GET 'Auth/Session'
    $readOnly = $account -eq 'ReadOnly'
    $tenant = if ($readOnly) { 'fy-readonly' } else { 'demo' }
    Assert-Fixture ($info.tenantId -eq $tenant -and $info.companyCode -eq $company -and
        $info.userName -eq $credential.UserName -and $info.tenantReadOnly -eq $readOnly) "$account scope"
    $permissions = switch ($account) {
        { $_ -in 'Full', 'ReadOnly' } { 'CrystalReports:View'; 'FiscalYears:View'; $actions | ForEach-Object { "FiscalYears:$_" } }
        'View' { 'FiscalYears:View' }
        'Denied' { }
        default { 'FiscalYears:View'; "FiscalYears:$account" }
    }
    Assert-Fixture ((($info.permissions | Sort-Object) -join ',') -ceq (($permissions | Sort-Object) -join ',')) "$account grants"
    $codes = ($info.companies.companyCode | Sort-Object) -join ','
    $allowed = if ($account -eq 'Full') { 'FY-QA-A,FY-QA-B' } else { $company }
    Assert-Fixture ($codes -eq $allowed) "$account companies"
    return $login
}

function Get-FixtureYears($session) {
    return (Invoke-FixtureRequest $session GET 'fiscal-years?pageSize=100&recordStatus=all').items
}

function Get-FixtureContext($session) {
    return Invoke-FixtureRequest $session GET 'fiscal-years/context'
}

function Set-FixtureSelection($session, $id) {
    return Invoke-FixtureRequest $session PUT 'fiscal-years/context' @{ fiscalYearId = $id }
}

function Set-FixtureCurrent($session, $id) {
    $year = Invoke-FixtureRequest $session GET "fiscal-years/$id"
    $result = Invoke-FixtureRequest $session POST "fiscal-years/$id/set-current" @{ rowVersion = $year.rowVersion }
    Assert-Fixture ($result.isCurrent -and $result.id -eq $id) 'set company current'
}

function Test-FixtureRejections($session, $account, $year) {
    $row = @{ rowVersion = $year.rowVersion }
    $path = "fiscal-years/$($year.id)"
    $inputYear = @{
        code = 'QA-REJECT'; nameEn = 'Rejected year'; nameAr = 'سنة مرفوضة'
        startDate = '2035-01-01'; endDate = '2035-12-31'; periodFrequency = 1
    }
    $status = if ($account -eq 'ReadOnly') { 423 } else { 403 }
    $before = @(Get-FixtureYears $session | Sort-Object id | Select-Object id, rowVersion)
    foreach ($action in $actions) {
        if ($action -eq $account) { continue }
        switch ($action) {
            'Create' { Invoke-FixtureRequest $session POST 'fiscal-years' $inputYear $status }
            'Edit' { Invoke-FixtureRequest $session PUT $path ($inputYear + $row) $status }
            'Archive' { Invoke-FixtureRequest $session DELETE $path $row $status }
            'Restore' { Invoke-FixtureRequest $session POST "$path/restore" $row $status }
            'SetCurrent' { Invoke-FixtureRequest $session POST "$path/set-current" $row $status }
            default { Invoke-FixtureRequest $session POST "$path/$($transitions[$action])" $row $status }
        }
    }
    $after = @(Get-FixtureYears $session | Sort-Object id | Select-Object id, rowVersion)
    Assert-Fixture (($before | ConvertTo-Json) -ceq ($after | ConvertTo-Json)) "$account denied writes unchanged"
    Write-Host "$account blocked other financial actions ($status), unchanged row versions"
}

function Get-YearByCode($session, $code) {
    $years = @(Get-FixtureYears $session | Where-Object code -eq $code)
    Assert-Fixture ($years.Count -eq 1) "unique year $code"
    return $years[0]
}

function Get-YearSnapshot($session) {
    return Get-FixtureYears $session | Sort-Object id | Select-Object id, rowVersion, status, isCurrent, isDeleted | ConvertTo-Json -Compress
}

function Switch-FixtureCompany($company) {
    $session = $sessions.Full
    $info = Invoke-FixtureRequest $session GET 'Auth/Session'
    $target = @($info.companies | Where-Object companyCode -eq $company)
    Assert-Fixture ($target.Count -eq 1) "membership in $company"
    if ($info.companyId -ne $target[0].id) {
        $sessions.Full = Invoke-FixtureRequest $session POST 'Auth/SwitchCompany' @{ companyId = $target[0].id }
    }
    Assert-Fixture ($sessions.Full.companyCode -eq $company -and $sessions.Full.tenantId -eq 'demo') "switch to $company"
}

function Restore-FixturePreference($session, $context) {
    $id = if ($context.hasUserOverride) { $context.selectedFiscalYear.id } else { $null }
    $restored = Set-FixtureSelection $session $id
    Assert-Fixture ($restored.hasUserOverride -eq $context.hasUserOverride -and
        $restored.selectedFiscalYear.id -eq $context.selectedFiscalYear.id) 'restore personal preference'
}

function Test-Isolation {
    $a = Get-FixtureContext $sessions.Full
    $view = Get-FixtureContext $sessions.View
    $a26 = Get-YearByCode $sessions.Full 'QA-2026'
    $a27 = Get-YearByCode $sessions.Full 'QA-2027'
    $b = $null
    $snapshot = $null
    $aChanged = $false
    $bChanged = $false
    try {
        if ($ExerciseWrites) {
            Assert-Fixture ($a.companyCurrentFiscalYear.status -eq 2) 'restorable current year A'
            $aChanged = $true
            Set-FixtureCurrent $sessions.SetCurrent $a26.id
            $selected = Set-FixtureSelection $sessions.Full $a27.id
            Assert-Fixture ($selected.hasUserOverride -and $selected.selectedFiscalYear.id -eq $a27.id -and
                $selected.companyCurrentFiscalYear.id -eq $a26.id) 'A working 2027 / current 2026'
            $other = Get-FixtureContext $sessions.View
            Assert-Fixture ($other.hasUserOverride -eq $view.hasUserOverride -and
                ($view.hasUserOverride -or $other.selectedFiscalYear.id -eq $a26.id)) 'independent view user'
        }
        $before = Get-YearSnapshot $sessions.Full
        $aIds = @(Get-FixtureYears $sessions.Full).id
        Switch-FixtureCompany 'FY-QA-B'
        $b = Get-FixtureContext $sessions.Full
        $b26 = Get-YearByCode $sessions.Full 'QA-2026'
        $b27 = Get-YearByCode $sessions.Full 'QA-2027'
        $snapshot = Get-YearSnapshot $sessions.Full
        $lookup = Invoke-FixtureRequest $sessions.Full GET 'fiscal-years/lookup'
        $list = Invoke-FixtureRequest $sessions.Full GET "fiscal-years?pageSize=100&recordStatus=all&companyId=$($sessions.View.companyId)"
        $visible = @($list.items.id) + @($lookup.id) + @($b.availableFiscalYears.id)
        Assert-Fixture (@($visible | Where-Object { $_ -in $aIds }).Count -eq 0) 'B list, lookup, context'
        Invoke-FixtureRequest $sessions.Full GET "fiscal-years/$($a26.id)" $null 404
        if ($ExerciseWrites) {
            Assert-Fixture ($b.companyCurrentFiscalYear.id -eq $b27.id) 'B current 2027'
            $bChanged = $true
            $selected = Set-FixtureSelection $sessions.Full $b26.id
            Assert-Fixture ($selected.hasUserOverride -and $selected.selectedFiscalYear.id -eq $b26.id) 'B working 2026'
            Invoke-FixtureRequest $sessions.Full PUT 'fiscal-years/context' @{ fiscalYearId = $a27.id } 400
            Invoke-FixtureRequest $sessions.Full POST "fiscal-years/$($a27.id)/set-current" @{ rowVersion = $a27.rowVersion } 404
            Assert-Fixture ((Get-FixtureContext $sessions.Full).selectedFiscalYear.id -eq $b26.id) 'B override survived invalid selection'
        }
        Switch-FixtureCompany 'FY-QA-A'
        Assert-Fixture ((Get-YearSnapshot $sessions.Full) -ceq $before) 'cross-company write rejected'
        if ($ExerciseWrites) {
            $back = Get-FixtureContext $sessions.Full
            Assert-Fixture ($back.hasUserOverride -and $back.selectedFiscalYear.id -eq $a27.id -and
                $back.companyCurrentFiscalYear.id -eq $a26.id) 'A override survived company switch'
            Switch-FixtureCompany 'FY-QA-B'
            $back = Get-FixtureContext $sessions.Full
            Assert-Fixture ($back.hasUserOverride -and $back.selectedFiscalYear.id -eq $b26.id -and
                $back.companyCurrentFiscalYear.id -eq $b27.id) 'B override survived company switch'
        }
        Write-Host 'Company list, lookup, detail and context isolated'
    } finally {
        try {
            if ($bChanged) {
                Switch-FixtureCompany 'FY-QA-B'
                Restore-FixturePreference $sessions.Full $b
                Assert-Fixture ((Get-YearSnapshot $sessions.Full) -ceq $snapshot) 'B unchanged'
            }
        } finally {
            if ($aChanged) { Set-FixtureCurrent $sessions.SetCurrent $a.companyCurrentFiscalYear.id }
            Switch-FixtureCompany 'FY-QA-A'
            if ($aChanged) { Restore-FixturePreference $sessions.Full $a }
        }
    }
}

function Test-YearLifecycle {
    $session = $sessions.Full
    $current = (Get-FixtureContext $session).companyCurrentFiscalYear
    Assert-Fixture ($current.status -eq 2) 'original Current must be open'
    $last = Get-FixtureYears $session | Sort-Object endDate -Descending | Select-Object -First 1
    $year = ([datetime]$last.endDate).Year + 1
    Assert-Fixture ($year -lt 9999) 'representable test year'
    $body = @{
        code = "FY-API-$year"; nameAr = "اختبار صلاحيات $year"; nameEn = "Permissions $year"
        startDate = "$year-01-01"; endDate = "$year-12-31"; periodFrequency = 1
    }
    $draft = Invoke-FixtureRequest $session POST 'fiscal-years' $body 201
    $path = "fiscal-years/$($draft.id)"
    Assert-Fixture ($draft.status -eq 1 -and $draft.periods.Count -eq 12) 'created draft'
    $steps = [ordered]@{
        Archive = @(1, 1); Restore = @(1, 1); Open = @(2, 2); SetCurrent = @(2, 2)
        BeginClosing = @(3, 2); Close = @(4, 3); Lock = @(5, 4); Reopen = @(2, 2)
    }
    $expectedCurrent = $current.id
    $previousVersion = $null
    try {
        foreach ($action in $steps.Keys) {
            $actor = $sessions[$action]
            $item = Get-YearByCode $actor $body.code
            $endpoint = switch ($action) {
                'Archive' { $path }
                'Restore' { "$path/restore" }
                'SetCurrent' { "$path/set-current" }
                default { "$path/$($transitions[$action])" }
            }
            $method = if ($action -eq 'Archive') { 'DELETE' } else { 'POST' }
            if ($previousVersion) {
                $snapshot = Get-YearSnapshot $session
                Invoke-FixtureRequest $actor $method $endpoint @{ rowVersion = $previousVersion } 409
                Assert-Fixture ((Get-YearSnapshot $session) -ceq $snapshot) "$action stale request rolled back"
            }
            $previousVersion = $item.rowVersion
            $status = if ($action -eq 'Archive') { 204 } else { 200 }
            Invoke-FixtureRequest $actor $method $endpoint @{ rowVersion = $item.rowVersion } $status | Out-Null
            if ($action -eq 'SetCurrent') { $expectedCurrent = $draft.id }
            $saved = Get-YearByCode $session $body.code
            Assert-Fixture ($saved.rowVersion -cne $item.rowVersion -and $saved.status -eq $steps[$action][0] -and
                $saved.isDeleted -eq ($action -eq 'Archive')) "$action state"
            $currents = @(Get-FixtureYears $session | Where-Object isCurrent)
            Assert-Fixture ($currents.Count -eq 1 -and $currents[0].id -eq $expectedCurrent) "$action single Current"
            if (!$saved.isDeleted) {
                $detail = Invoke-FixtureRequest $session GET $path
                $incorrect = @($detail.periods | Where-Object status -ne $steps[$action][1])
                Assert-Fixture ($detail.periods.Count -eq 12 -and !$incorrect.Count) "$action periods"
            }
            Write-Host "$($body.code) FY-$action succeeded"
        }
    } finally {
        $final = Get-FixtureContext $session
        if ($final.companyCurrentFiscalYear.id -eq $draft.id) { Set-FixtureCurrent $sessions.SetCurrent $current.id }
        Assert-Fixture ((Get-FixtureContext $session).companyCurrentFiscalYear.id -eq $current.id) 'original Current restored'
    }
}

try {
    foreach ($account in $accounts) {
        $company = if ($account -eq 'ReadOnly') { 'FY-QA-RO' } else { 'FY-QA-A' }
        $session = Get-FixtureSession $account $company
        if ($account -eq 'Denied') {
            $id = (Get-YearByCode $sessions.View 'QA-2026').id
            foreach ($path in 'fiscal-years', 'fiscal-years/context', 'fiscal-years/lookup', "fiscal-years/$id") {
                Invoke-FixtureRequest $session GET $path $null 403
            }
            if ($ExerciseWrites) { Invoke-FixtureRequest $session PUT 'fiscal-years/context' @{ fiscalYearId = $id } 403 }
        } else {
            $target = Get-YearByCode $session 'QA-2027'
            if ($ExerciseWrites -and $account -ne 'Full') { Test-FixtureRejections $session $account $target }
            if ($ExerciseWrites -and $account -in 'ReadOnly','View') {
                $context = Get-FixtureContext $session
                try {
                    $other = $context.availableFiscalYears | Where-Object { $_.id -ne $context.selectedFiscalYear.id -and $_.status -eq 2 } | Select-Object -First 1
                    Assert-Fixture ($other.id -gt 0) 'alternative working year'
                    Set-FixtureSelection $session $other.id | Out-Null
                    $changed = Get-FixtureContext $session
                    Assert-Fixture ($changed.selectedFiscalYear.id -eq $other.id -and
                        $changed.companyCurrentFiscalYear.id -eq $context.companyCurrentFiscalYear.id) "$account preference only"
                } finally { Restore-FixturePreference $session $context }
            }
        }
        Write-Host "FY-$account permissions verified"
    }
    Test-Isolation
    if ($ExerciseWrites) { Test-YearLifecycle }
} finally {
    $failed = @()
    foreach ($key in $sessions.Keys) {
        try { Invoke-FixtureRequest $null POST 'Auth/LogOut' @{ refreshToken = $sessions[$key].refreshToken } 204 }
        catch { $failed += $key }
    }
    if ($failed.Count) { Write-Warning "Could not confirm logout for $failed" }
}
Write-Host "Fiscal Years demo checks passed. ExerciseWrites=$ExerciseWrites"
