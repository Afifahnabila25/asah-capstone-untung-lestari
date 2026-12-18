const number = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
export const formatNumber = (value: number) => number.format(value);
export const rupiah = (value: number) => `Rp${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(value)}`;
export const kg = (value: number) => `${formatNumber(value)} kg`;
export const percent = (value: number | null) => value === null ? '—' : `${formatNumber(value)}%`;
export const dateLabel = (date: string) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
