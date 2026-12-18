import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { defer, from, map, switchMap, timeout } from 'rxjs';
import * as z from 'zod/mini';
import { ERP_API_ORIGIN } from '../../../config/api-origin';
import { BrowserMutationSecurity, type Session } from '../../auth/session.public-api';

const id = z.int().check(z.positive());
const geography = z.object({
  companyId: id,
  defaultCountryId: z.nullable(id),
  registrationCountryId: z.nullable(id),
  countries: z.array(
    z.object({ id, nameEn: z.string(), nameAr: z.string(), isSelected: z.boolean() }),
  ),
});
export type Geography = z.infer<typeof geography>;
export type GeographyDraft = {
  countryIds: readonly number[];
  defaultCountryId: number;
  registrationCountryId: number;
};
const mode = z.enum(['online-only', 'offline-read', 'offline-draft', 'offline-command']);
export type OfflineMode = z.infer<typeof mode>;
const offline = z.object({
  tenantId: z.string(),
  companyId: id,
  rowVersion: z.nullable(z.string()),
  modes: z.record(z.string(), mode),
  capabilities: z.array(z.object({ id: z.string(), supportedModes: z.array(mode) })),
});
export type OfflinePolicy = z.infer<typeof offline>;
const messages = z.record(z.string(), z.string());

@Injectable({ providedIn: 'root' })
export class CompanySettingsService {
  private readonly http = inject(HttpClient);
  private readonly security = inject(BrowserMutationSecurity);
  private readonly origin = inject(ERP_API_ORIGIN) + '/api/v1/';

  geography(actor: Session) {
    return this.get('company-geographic-scope').pipe(
      map((body) => this.geographyResult(body, actor)),
    );
  }

  saveGeography(actor: Session, draft: GeographyDraft) {
    return this.put('company-geographic-scope', draft).pipe(
      map((body) => this.geographyResult(body, actor)),
    );
  }

  offline(actor: Session) {
    return this.get('offline-operations/policy').pipe(map((body) => this.policy(body, actor)));
  }

  saveOffline(
    actor: Session,
    modes: Readonly<Record<string, OfflineMode>>,
    rowVersion: string | null,
  ) {
    return this.put('offline-operations/policy', { modes, rowVersion }).pipe(
      map((body) => this.policy(body, actor)),
    );
  }

  messages(language: string) {
    return this.get('localization/getLocalization/' + encodeURIComponent(language)).pipe(
      map((body) => Object.entries(messages.parse(body)).map(([key, value]) => ({ key, value }))),
    );
  }

  saveMessage(language: string, key: string, value: string) {
    return this.put('localization/updateLocalizationKey', { language, key, value });
  }

  private geographyResult(body: unknown, actor: Session): Geography {
    const result = geography.parse(body);
    if (
      result.companyId !== actor.companyId ||
      new Set(result.countries.map((row) => row.id)).size !== result.countries.length
    )
      throw Error('Invalid operating-country scope');
    return result;
  }

  private policy(body: unknown, actor: Session): OfflinePolicy {
    const result = offline.parse(body);
    if (
      result.companyId !== actor.companyId ||
      result.tenantId !== actor.tenantId ||
      new Set(result.capabilities.map((row) => row.id)).size !== result.capabilities.length ||
      result.capabilities.some(
        (row) => !row.supportedModes.some((value) => value === result.modes[row.id]),
      )
    )
      throw Error('Invalid offline policy scope or modes');
    return result;
  }

  private get(path: string) {
    return this.http
      .get<unknown>(this.origin + path, { withCredentials: true })
      .pipe(timeout(10000));
  }

  private put(path: string, body: unknown) {
    return defer(() =>
      from(this.security.csrf()).pipe(
        switchMap((token) =>
          this.http.put<unknown>(this.origin + path, body, {
            withCredentials: true,
            headers: { 'X-ERP-XSRF': token },
          }),
        ),
        timeout(10000),
      ),
    );
  }
}
