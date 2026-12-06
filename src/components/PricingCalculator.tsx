import { FC, FormEvent, useMemo, useState } from 'react';
import { Calculator, DollarSign, Crown, ArrowRight, Server, HardDrive, Wifi, Database, Code, Zap, Download, Loader2, ShieldCheck, type LucideIcon } from 'lucide-react';
import { Slider } from './ui/slider';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { CloudIcon } from './CloudIcon';
import { CHECKOUT_URL } from '@/lib/links';
import { normalizeWebsite } from '@/lib/website';
import { INITIAL_USAGE, USAGE_FIELDS, estimateAll, type Usage, type UsageId } from '@/data/pricing';

const FIELD_ICONS: Record<UsageId, LucideIcon> = {
  compute: Server,
  storage: HardDrive,
  bandwidth: Wifi,
  database: Database,
  functions: Code,
  api: Zap,
};

export const PricingCalculator: FC = () => {
  const [usage, setUsage] = useState<Usage>(INITIAL_USAGE);

  const estimates = useMemo(() => estimateAll(usage), [usage]);
  const lowestPrice = estimates[0].monthly;

  const [website, setWebsite] = useState('');
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState(false);

  const handleExport = async (e: FormEvent) => {
    e.preventDefault();
    const host = normalizeWebsite(website);
    if (!host) {
      setExportError('Enter a valid website, e.g. yourcompany.com');
      return;
    }
    setExportError('');
    setExporting(true);
    try {
      // The canvas renderer is only fetched when someone actually exports.
      const { downloadEstimate } = await import('@/lib/exportEstimate');
      await downloadEstimate(host, usage, estimates);
    } catch {
      setExportError('Sorry, the image could not be created in this browser.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <section className="px-4 py-20">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 text-center">
          <div className="glass-card mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2">
            <Calculator className="h-4 w-4 text-primary" aria-hidden />
            <span className="text-sm font-medium">Interactive Tool</span>
          </div>
          <h2 className="mb-4 text-3xl font-bold sm:text-4xl">
            <span className="gradient-text">Pricing</span> Calculator
          </h2>
          <p className="mx-auto max-w-2xl text-muted-foreground">
            Estimate your monthly cloud costs across all providers. Adjust the sliders to match your expected usage.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="glass-card rounded-2xl p-6 sm:p-8">
            <div className="space-y-8">
              {USAGE_FIELDS.map((field) => {
                const Icon = FIELD_ICONS[field.id];
                return (
                  <div key={field.id}>
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`rounded-lg p-2 ${field.iconBg}`}>
                          <Icon className={`h-5 w-5 ${field.iconColor}`} aria-hidden />
                        </div>
                        <span className="font-semibold">{field.label}</span>
                      </div>
                      <span className={`text-2xl font-bold ${field.iconColor}`}>
                        {usage[field.id]}
                        <span className="text-sm text-muted-foreground">{field.unit}</span>
                      </span>
                    </div>
                    <Slider
                      value={[usage[field.id]]}
                      onValueChange={([value]) => setUsage((prev) => ({ ...prev, [field.id]: value }))}
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      aria-label={field.label}
                      className="w-full"
                    />
                    <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                      <span>0</span>
                      <span>{field.maxLabel}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 sm:p-8">
            <h3 className="mb-6 flex items-center gap-2 text-xl font-bold">
              <DollarSign className="h-5 w-5 text-primary" aria-hidden />
              Estimated Monthly Costs
            </h3>

            <ol className="space-y-4" aria-live="polite">
              {estimates.map((est) => {
                const isLowest = est.monthly === lowestPrice;
                return (
                  <li
                    key={est.id}
                    className={`rounded-xl border p-4 transition-colors duration-300 ${
                      isLowest
                        ? 'border-primary/50 bg-primary/10'
                        : 'border-border/50 bg-secondary/50 hover:border-border'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`rounded-lg p-2 gradient-${est.id}`}>
                          <CloudIcon provider={est.id} size={20} className="text-white" />
                        </div>
                        <div>
                          <p className="font-semibold">{est.provider}</p>
                          {est.savings && <p className="text-xs text-muted-foreground">{est.savings}</p>}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`text-xl font-bold ${isLowest ? 'text-primary' : ''}`}>${est.monthly.toFixed(2)}</p>
                        {isLowest && (
                          <span className="rounded-full bg-primary/20 px-2 py-0.5 text-xs font-medium text-primary">
                            Lowest estimate
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>

            <form
              onSubmit={handleExport}
              noValidate
              className="mt-6 rounded-xl border border-border/60 bg-secondary/40 p-5"
            >
              <label htmlFor="estimate-website" className="mb-2 block text-sm font-semibold">
                Your Website
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Input
                  id="estimate-website"
                  type="text"
                  inputMode="url"
                  autoComplete="url"
                  spellCheck={false}
                  placeholder="yourcompany.com"
                  value={website}
                  onChange={(e) => {
                    setWebsite(e.target.value);
                    if (exportError) setExportError('');
                  }}
                  aria-invalid={Boolean(exportError)}
                  aria-describedby="estimate-export-help"
                  className="rounded-full bg-card px-4"
                />
                <Button
                  type="submit"
                  disabled={exporting}
                  className="shrink-0 rounded-full px-6 font-semibold shadow-md"
                >
                  {exporting ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />}
                  Download PNG
                </Button>
              </div>
              {exportError && (
                <p role="alert" className="mt-2 text-sm text-destructive">
                  {exportError}
                </p>
              )}
              <p id="estimate-export-help" className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="mt-px h-4 w-4 shrink-0 text-primary" aria-hidden />
                You can download reference prices as a PNG to share with your team - no data is stored on our servers.
              </p>
            </form>

            <p className="mt-6 text-center text-xs text-muted-foreground">
              * Estimates are illustrative, based on simplified list prices. Actual costs vary by region, instance type
              and usage patterns. Always check the provider's own calculator.
            </p>
          </div>
        </div>

        <a
          href={CHECKOUT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-8 flex flex-col items-center gap-4 rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/15 via-primary/5 to-transparent p-6 text-center transition-shadow hover:shadow-lg sm:p-8 lg:flex-row lg:justify-between lg:text-left"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Insider offer</p>
            <p className="mt-1 text-2xl font-extrabold leading-tight sm:text-3xl">
              Save up to <span className="gradient-text">100%</span> of your initial cloud hosting costs
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-md transition-transform group-hover:scale-105">
            <Crown className="h-4 w-4" aria-hidden />
            Join the Exclusive Insider's Club
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </span>
        </a>
      </div>
    </section>
  );
};
