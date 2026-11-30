import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format, subDays } from 'date-fns';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  RotateCcw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { toast } from 'sonner';
import { SupplierLayout } from '@/components/supplier/SupplierLayout';
import { Badge, CardHeader } from '@/components/supplier/shared';
import { BRAND, card, downloadFile, fadeUp, parseCsv } from '@/components/supplier/helpers';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useCreateProperties, useSupplierProperties, type NewSupplierProperty } from '@/hooks/useSupplier';
import { cn } from '@/lib/utils';

const COLUMNS = ['name', 'city', 'postcode', 'max_guests', 'bedrooms', 'bathrooms', 'nightly_rate'] as const;
const MAX_ROWS = 500;
const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

const TEMPLATE = [
  COLUMNS.join(','),
  'Thames Wharf Apartment,London,SE16 4DG,4,2,1,155',
  'Royal Mile Residence,Edinburgh,EH1 2PB,6,3,2,190',
  'Clifton Village Flat,Bristol,BS8 4AA,3,2,1,115',
].join('\n');

const SAMPLE = [
  COLUMNS.join(','),
  'Thames Wharf Apartment,London,SE16 4DG,4,2,1,155',
  'Royal Mile Residence,Edinburgh,EH1 2PB,6,3,2,190',
  'Clifton Village Flat,Bristol,BS8 4AA,3,2,1,115',
  '"Spinningfields Penthouse, Level 12",Manchester,M3 3EB,4,2,2,240',
  'Riverside Loft,London,SE1 9PH,4,2,1,145',
  'Quayside Studio,Newcastle,NE1,2,1,1,85',
  'Georgian Townhouse,Bath,BA1 2QH,8,4,3,',
].join('\n');

interface ParsedRow {
  line: number;
  values: Record<(typeof COLUMNS)[number], string>;
  errors: string[];
}

interface ImportRecord {
  id: string;
  file: string;
  at: Date;
  rows: number;
  imported: number;
  failed: number;
}

const importHistory: ImportRecord[] = [
  { id: 'imp-3', file: 'q3-new-listings.csv', at: subDays(new Date(), 12), rows: 4, imported: 4, failed: 0 },
  { id: 'imp-2', file: 'york-liverpool.csv', at: subDays(new Date(), 41), rows: 3, imported: 2, failed: 1 },
  { id: 'imp-1', file: 'portfolio-initial.csv', at: subDays(new Date(), 186), rows: 5, imported: 5, failed: 0 },
];

function validate(text: string, existing: string[]): { rows: ParsedRow[]; error?: string } {
  const [header, ...body] = parseCsv(text);
  if (!header) return { rows: [], error: 'The file is empty.' };
  const cols = header.map((h) => h.trim().toLowerCase());
  const missing = COLUMNS.filter((c) => !cols.includes(c));
  if (missing.length) return { rows: [], error: `Missing column${missing.length > 1 ? 's' : ''}: ${missing.join(', ')}` };
  if (body.length > MAX_ROWS) return { rows: [], error: `Files are limited to ${MAX_ROWS} rows (found ${body.length}).` };
  const rows = body.map((r, i) => ({
    line: i + 2,
    values: Object.fromEntries(COLUMNS.map((c) => [c, (r[cols.indexOf(c)] ?? '').trim()])) as ParsedRow['values'],
    errors: [],
  }));
  return { rows: checkRows(rows, existing) };
}

function checkRows(rows: ParsedRow[], existing: string[]): ParsedRow[] {
  const seen = new Set(existing.map((n) => n.toLowerCase()));
  return rows.map(({ line, values }) => {
    const errors: string[] = [];
    if (!values.name) errors.push('Name is required');
    else if (seen.has(values.name.toLowerCase())) errors.push('Duplicate listing name');
    if (!values.city) errors.push('City is required');
    if (!UK_POSTCODE.test(values.postcode)) errors.push('Invalid UK postcode');
    (['max_guests', 'bedrooms', 'bathrooms', 'nightly_rate'] as const).forEach((c) => {
      const n = Number(values[c]);
      if (!values[c] || !Number.isInteger(n) || n <= 0) errors.push(`${c.replace('_', ' ')} must be a whole number above 0`);
    });
    if (values.name) seen.add(values.name.toLowerCase());
    return { line, values, errors };
  });
}

const steps = ['Upload file', 'Review & validate', 'Import'];

export default function SupplierBulkUpload() {
  const { data: properties } = useSupplierProperties();
  const create = useCreateProperties();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [errorsOnly, setErrorsOnly] = useState(false);
  const [publish, setPublish] = useState(false);
  const [result, setResult] = useState<ImportRecord | null>(null);
  const [history, setHistory] = useState(importHistory);

  const existingNames = (properties ?? []).map((p) => p.name);
  const step = result ? steps.length : file ? 1 : 0;
  const valid = rows.filter((r) => !r.errors.length);
  const invalid = rows.length - valid.length;
  const shown = errorsOnly ? rows.filter((r) => r.errors.length) : rows;

  const load = (name: string, size: number, text: string) => {
    const { rows: parsed, error } = validate(text, existingNames);
    if (error) {
      toast.error(error);
      return;
    }
    if (!parsed.length) {
      toast.error('The file has a header but no rows.');
      return;
    }
    setFile({ name, size });
    setRows(parsed);
    setErrorsOnly(false);
    setResult(null);
  };

  const readFile = (f: File | undefined) => {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith('.csv')) {
      toast.error('Please upload a .csv file');
      return;
    }
    if (f.size > 2 * 1024 * 1024) {
      toast.error('Files are limited to 2 MB');
      return;
    }
    f.text().then((text) => load(f.name, f.size, text));
  };

  const reset = () => {
    setFile(null);
    setRows([]);
    setResult(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const runImport = () => {
    const input: NewSupplierProperty[] = valid.map(({ values: v }) => ({
      name: v.name,
      city: v.city,
      postcode: v.postcode.toUpperCase(),
      maxGuests: Number(v.max_guests),
      beds: Number(v.bedrooms),
      baths: Number(v.bathrooms),
      nightlyRate: Number(v.nightly_rate),
      status: publish ? 'active' : 'inactive',
    }));
    create.mutate(input, {
      onSuccess: (created) => {
        const record = { id: `imp-${Date.now()}`, file: file?.name ?? 'upload.csv', at: new Date(), rows: rows.length, imported: created.length, failed: invalid };
        setResult(record);
        importHistory.unshift(record);
        setHistory([...importHistory]);
        toast.success(`${created.length} propert${created.length === 1 ? 'y' : 'ies'} imported`);
      },
      onError: () => toast.error('Import failed, please try again'),
    });
  };

  return (
    <SupplierLayout title="Bulk upload">
      <div className="mx-auto max-w-[1480px] space-y-6">
        <motion.div {...fadeUp(0)} className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Bulk upload</h1>
            <p className="mt-1 text-sm text-zinc-500">Add many listings at once from a CSV file. Rows are validated before anything is imported.</p>
          </div>
          <Button variant="outline" size="sm" className="h-9" onClick={() => downloadFile(TEMPLATE, 'grhum-property-template.csv')}>
            <Download className="mr-2 h-4 w-4" /> Download template
          </Button>
        </motion.div>

        <motion.ol {...fadeUp(0.05)} className={cn(card, 'flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4')}>
          {steps.map((s, i) => (
            <li key={s} className="flex items-center gap-2.5 text-sm">
              <span
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold',
                  i < step ? 'text-white' : i === step ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-500',
                )}
                style={i < step ? { backgroundColor: BRAND } : undefined}
              >
                {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className={cn('font-medium', i <= step ? 'text-zinc-900' : 'text-zinc-400')}>{s}</span>
              {i < steps.length - 1 && <span className="ml-3 hidden h-px w-16 bg-zinc-200 sm:block" />}
            </li>
          ))}
        </motion.ol>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {result ? (
              <motion.section {...fadeUp(0)} className={cn(card, 'px-6 py-12 text-center')}>
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
                <h2 className="mt-4 text-lg font-semibold text-zinc-900">
                  {result.imported} propert{result.imported === 1 ? 'y' : 'ies'} imported
                </h2>
                <p className="mx-auto mt-1 max-w-md text-sm text-zinc-500">
                  {publish ? 'They are live and accepting bookings.' : 'They were saved as paused drafts — publish each one from Properties when ready.'}
                  {result.failed ? ` ${result.failed} row${result.failed > 1 ? 's' : ''} with errors ${result.failed > 1 ? 'were' : 'was'} skipped.` : ''}
                </p>
                <div className="mt-6 flex justify-center gap-2">
                  <Button variant="outline" onClick={reset}>
                    <RotateCcw className="mr-2 h-4 w-4" /> Upload another file
                  </Button>
                  <Button asChild className="text-white" style={{ backgroundColor: BRAND }}>
                    <Link to="/supplier/properties">
                      View properties <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </motion.section>
            ) : !file ? (
              <motion.section {...fadeUp(0.1)} className={card}>
                <CardHeader title="Upload CSV" description="UTF-8 encoded, up to 2 MB and 500 rows" />
                <div className="p-5">
                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      readFile(e.dataTransfer.files[0]);
                    }}
                    className={cn(
                      'flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-16 text-center transition-colors',
                      dragging ? 'border-emerald-500 bg-emerald-50/50' : 'border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50/60',
                    )}
                  >
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100">
                      <UploadCloud className="h-6 w-6 text-zinc-600" />
                    </span>
                    <p className="mt-4 text-sm font-medium text-zinc-900">
                      Drop your CSV here, or <span className="text-emerald-700 underline underline-offset-2">browse</span>
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">Use the template so the columns match.</p>
                    <input ref={inputRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => readFile(e.target.files?.[0])} />
                  </label>
                  <div className="mt-4 flex items-center justify-center gap-2 text-xs text-zinc-500">
                    No file handy?
                    <button type="button" className="font-medium text-zinc-900 underline underline-offset-2" onClick={() => load('sample-listings.csv', SAMPLE.length, SAMPLE)}>
                      Try with sample data
                    </button>
                  </div>
                </div>
              </motion.section>
            ) : (
              <motion.section {...fadeUp(0)} className={card}>
                <CardHeader
                  title="Review rows"
                  description={`${file.name} · ${(file.size / 1024).toFixed(1)} KB · ${rows.length} rows`}
                  action={
                    <Button variant="ghost" size="sm" className="h-8 text-zinc-500" onClick={reset}>
                      <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Choose another file
                    </Button>
                  }
                />
                <div className="grid grid-cols-3 divide-x divide-zinc-100 border-b border-zinc-100">
                  {[
                    ['Rows found', rows.length, 'text-zinc-900'],
                    ['Ready to import', valid.length, 'text-emerald-700'],
                    ['Need fixing', invalid, invalid ? 'text-red-600' : 'text-zinc-900'],
                  ].map(([k, v, c]) => (
                    <div key={k as string} className="px-5 py-3">
                      <p className="text-xs text-zinc-500">{k}</p>
                      <p className={cn('mt-0.5 text-lg font-semibold tabular-nums', c as string)}>{v}</p>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-3 px-5 py-3 text-xs text-zinc-600">
                  <label className="flex items-center gap-2">
                    <Switch className="data-[state=checked]:bg-[#0f3d2e]" checked={errorsOnly} onCheckedChange={setErrorsOnly} disabled={!invalid} /> Show rows with errors only
                  </label>
                </div>
                <div className="max-h-[420px] overflow-auto">
                  <table className="w-full min-w-[680px] text-sm">
                    <thead className="sticky top-0 z-10">
                      <tr className="border-y border-zinc-100 bg-zinc-50 text-left text-[11px] font-medium uppercase tracking-wide text-zinc-500">
                        {['Row', 'Listing', 'Guests · beds · baths', 'Rate', 'Validation', ''].map((c) => (
                          <th key={c} className="px-4 py-2.5 font-medium">
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {shown.map((r) => (
                        <tr key={r.line} className={cn(r.errors.length && 'bg-red-50/40')}>
                          <td className="px-4 py-2.5 font-mono text-xs text-zinc-400">{r.line}</td>
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-zinc-900">{r.values.name || <span className="text-zinc-300">Missing name</span>}</p>
                            <p className="text-xs text-zinc-500">
                              {r.values.city || '—'} · {r.values.postcode || '—'}
                            </p>
                          </td>
                          <td className="px-4 py-2.5 tabular-nums text-zinc-700">
                            {r.values.max_guests || '—'} · {r.values.bedrooms || '—'} · {r.values.bathrooms || '—'}
                          </td>
                          <td className="px-4 py-2.5 tabular-nums text-zinc-700">{r.values.nightly_rate ? `£${r.values.nightly_rate}` : '—'}</td>
                          <td className="px-4 py-2.5">
                            {r.errors.length ? (
                              <div className="space-y-0.5">
                                {r.errors.map((e) => (
                                  <p key={e} className="flex items-center gap-1 text-xs text-red-600">
                                    <AlertCircle className="h-3 w-3 shrink-0" /> {e}
                                  </p>
                                ))}
                              </div>
                            ) : (
                              <Badge tone="green">Valid</Badge>
                            )}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-zinc-400 hover:text-red-600" aria-label={`Remove row ${r.line}`} onClick={() => setRows((rs) => checkRows(rs.filter((x) => x.line !== r.line), existingNames))}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 px-5 py-4">
                  <label className="flex items-center gap-2 text-sm text-zinc-700">
                    <Switch className="data-[state=checked]:bg-[#0f3d2e]" checked={publish} onCheckedChange={setPublish} /> Publish listings immediately
                  </label>
                  <Button className="text-white" style={{ backgroundColor: BRAND }} disabled={!valid.length || create.isPending} onClick={runImport}>
                    {create.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Import {valid.length} valid row{valid.length === 1 ? '' : 's'}
                  </Button>
                </div>
              </motion.section>
            )}
          </div>

          <div className="space-y-6 lg:col-span-4">
            <motion.section {...fadeUp(0.15)} className={card}>
              <CardHeader title="File requirements" />
              <ul className="divide-y divide-zinc-100 text-sm">
                {[
                  ['name', 'Unique listing name'],
                  ['city', 'Town or city'],
                  ['postcode', 'Full UK postcode, e.g. SE1 9PH'],
                  ['max_guests', 'Whole number above 0'],
                  ['bedrooms', 'Whole number above 0'],
                  ['bathrooms', 'Whole number above 0'],
                  ['nightly_rate', 'GBP per night, no symbol'],
                ].map(([c, d]) => (
                  <li key={c} className="flex items-center justify-between gap-3 px-5 py-2.5">
                    <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[12px] text-zinc-800">{c}</code>
                    <span className="text-right text-xs text-zinc-500">{d}</span>
                  </li>
                ))}
              </ul>
            </motion.section>

            <motion.section {...fadeUp(0.2)} className={card}>
              <CardHeader title="Import history" description={`${history.length} imports`} />
              <ul className="divide-y divide-zinc-100">
                {history.map((h) => (
                  <li key={h.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-zinc-100">
                      <FileSpreadsheet className="h-4 w-4 text-zinc-600" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-zinc-900">{h.file}</p>
                      <p className="text-xs text-zinc-500">{format(h.at, 'd MMM yyyy, HH:mm')}</p>
                    </div>
                    <Badge tone={h.failed ? 'amber' : 'green'}>
                      {h.imported}/{h.rows}
                    </Badge>
                  </li>
                ))}
              </ul>
            </motion.section>
          </div>
        </div>
      </div>
    </SupplierLayout>
  );
}
