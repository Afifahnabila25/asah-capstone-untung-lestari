export type Purchase = { id: string; date: string; supplier: string; type: string; kg: number; value: number };
export type Production = { id: string; date: string; input: number; output: number | null; status: string };
export type Sale = { date: string; factory: string; kg: number; value: number };
export type Expense = { date: string; kind: string; value: number };
export type Movement = { date: string; amount: number };
export const purchases: Purchase[] = [
  {id:'N01',date:'2026-01-08',supplier:'Pemasok A',type:'Tunggal',kg:2400,value:14400000},
  {id:'N02',date:'2026-02-10',supplier:'Pemasok B',type:'Tunggal',kg:3100,value:18910000},
  {id:'N03',date:'2026-03-11',supplier:'Pemasok A',type:'Gabungan',kg:1900,value:11780000},
  {id:'N03',date:'2026-03-11',supplier:'Pemasok C',type:'Gabungan',kg:1100,value:6820000},
  {id:'N04',date:'2026-04-14',supplier:'Pemasok C',type:'Tunggal',kg:2800,value:17640000},
  {id:'N05',date:'2026-05-09',supplier:'Pemasok B',type:'Tunggal',kg:3600,value:22320000},
  {id:'N06',date:'2026-06-12',supplier:'Pemasok A',type:'Tunggal',kg:3200,value:20160000},
];
export const production: Production[] = [
  {id:'KL-01',date:'2026-01-15',input:2200,output:1430,status:'Selesai'}, {id:'KL-02',date:'2026-02-17',input:3000,output:1920,status:'Selesai'},
  {id:'KL-03',date:'2026-03-18',input:2800,output:1820,status:'Selesai'}, {id:'KL-04',date:'2026-04-20',input:2600,output:1690,status:'Selesai'},
  {id:'KL-05',date:'2026-05-18',input:3400,output:2176,status:'Selesai'}, {id:'KL-06',date:'2026-06-19',input:3000,output:1950,status:'Selesai'},
  {id:'KL-07',date:'2026-06-23',input:900,output:null,status:'Selesai'},
];
export const sales: Sale[] = [
  {date:'2026-01-22',factory:'Pabrik A',kg:1000,value:11200000}, {date:'2026-02-22',factory:'Pabrik B',kg:1500,value:17250000},
  {date:'2026-03-23',factory:'Pabrik tidak tercatat',kg:1400,value:16240000}, {date:'2026-04-25',factory:'Pabrik A',kg:1500,value:17700000},
  {date:'2026-05-24',factory:'Pabrik B',kg:1900,value:22610000}, {date:'2026-06-25',factory:'Pabrik A',kg:1800,value:21600000},
];
export const expenses: Expense[] = [
  {date:'2026-01-24',kind:'Transportasi',value:900000}, {date:'2026-02-25',kind:'Listrik',value:750000}, {date:'2026-03-25',kind:'Tenaga kerja',value:1200000},
  {date:'2026-04-27',kind:'Transportasi',value:1000000}, {date:'2026-05-26',kind:'Listrik',value:830000}, {date:'2026-06-27',kind:'Tenaga kerja',value:1350000},
];
export const movements: Movement[] = [
  {date:'2026-01-01',amount:500},
  ...production.filter(p => p.output !== null).map(p => ({date:p.date,amount:p.output ?? 0})),
  ...sales.map(s => ({date:s.date,amount:-s.kg})),
];
export const inPeriod = <T extends {date:string}>(items:T[], from:string, to:string) => items.filter(item => item.date >= from && item.date <= to);
export const sum = <T>(items:T[], select:(item:T)=>number) => items.reduce((total,item)=>total+select(item),0);
export const ratio = (numerator:number, denominator:number) => denominator ? numerator / denominator : null;
export const stockAt = (to:string) => sum(movements.filter(item => item.date <= to), item => item.amount);
export const months = ['2026-01','2026-02','2026-03','2026-04','2026-05','2026-06'];
