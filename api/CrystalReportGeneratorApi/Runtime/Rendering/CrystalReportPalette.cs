using CrystalDecisions.CrystalReports.Engine;
using System;
using System.Collections.Generic;

namespace CrystalReportGeneratorApi.Runtime.Rendering
{
    // Only reserved colour formulas opt into theming. Never interpret a request value as a formula.
    internal static class CrystalReportPalette
    {
        private static readonly string[] Roles =
        {
            "ErpHeader", "ErpOnHeader", "ErpBand", "ErpStripe", "ErpText", "ErpAccent", "ErpMuted"
        };

        // Light print tokens. Paper stays white even when the application is dark.
        private static readonly Dictionary<string, string[]> Palettes =
            new Dictionary<string, string[]>(StringComparer.Ordinal)
            {
                ["green"] = new[] { "0F766E", "FFFFFF", "EAF4F1", "F5FAF9", "172026", "0B625C", "5C6970" },
                ["orange"] = new[] { "C2410C", "FFFFFF", "FCEDE3", "FFF8F4", "172026", "9A3412", "5C6970" },
                ["blue"] = new[] { "1D4ED8", "FFFFFF", "E8F0FA", "F5F8FE", "172026", "1E40AF", "5C6970" },
                ["navy"] = new[] { "1E3A8A", "FFFFFF", "E6EBF4", "F4F6FA", "0F172A", "1E3A8A", "475569" },
                ["monochrome"] = new[] { "171717", "FFFFFF", "ECECEC", "F7F7F7", "111111", "262626", "525252" },
                ["black-white"] = new[] { "FFFFFF", "000000", "FFFFFF", "FFFFFF", "000000", "000000", "000000" }
            };

        internal static bool Supports(string palette) =>
            string.IsNullOrEmpty(palette) || palette == "original" || Palettes.ContainsKey(palette);

        internal static void Apply(ReportDocument document, string palette)
        {
            if (string.IsNullOrEmpty(palette) || palette == "original") return;
            if (!Palettes.TryGetValue(palette, out var colors))
                throw new ArgumentOutOfRangeException(nameof(palette));

            foreach (FormulaFieldDefinition formula in document.DataDefinition.FormulaFields)
            {
                var index = Array.FindIndex(Roles, role =>
                    string.Equals(role, formula.Name.Trim('{', '@', '}'), StringComparison.OrdinalIgnoreCase));
                if (index < 0) continue;

                var rgb = Convert.ToInt32(colors[index], 16);
                formula.Text = FormattableString.Invariant(
                    $"Color({rgb >> 16},{(rgb >> 8) & 255},{rgb & 255})");
            }
        }
    }
}
