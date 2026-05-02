import { useState, useEffect, useMemo } from 'react';
import { Calculator, Clock, Coins, Palmtree, Wallet, Settings, X, Play, Square, Coffee, Utensils, Percent } from 'lucide-react';
import { getWorkingDaysInMonth } from './utils/calculator';
import type { MonthInfo } from './utils/calculator';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function App() {
  // 持久化状态
  const [salaryStr, setSalaryStr] = useState<string>(() => localStorage.getItem('wage_salary') || '10000');
  const [startTimeStr, setStartTimeStr] = useState<string>(() => localStorage.getItem('wage_start_time') || '09:00');
  const [holidayOvertimeHoursStr, setHolidayOvertimeHoursStr] = useState<string>(() => localStorage.getItem('wage_holiday_overtime') || '8');
  const [multiplierStr, setMultiplierStr] = useState<string>(() => localStorage.getItem('wage_multiplier') || '2.1');
  
  const [monthInfo, setMonthInfo] = useState<MonthInfo | null>(null);
  const [isHolidayMode, setIsHolidayMode] = useState(false);
  const [now, setNow] = useState(new Date());
  
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isStarted, setIsStarted] = useState(false);

  // 同步本地存储
  useEffect(() => { localStorage.setItem('wage_salary', salaryStr); }, [salaryStr]);
  useEffect(() => { localStorage.setItem('wage_start_time', startTimeStr); }, [startTimeStr]);
  useEffect(() => { localStorage.setItem('wage_holiday_overtime', holidayOvertimeHoursStr); }, [holidayOvertimeHoursStr]);
  useEffect(() => { localStorage.setItem('wage_multiplier', multiplierStr); }, [multiplierStr]);

  useEffect(() => {
    async function fetchInfo() {
      const info = await getWorkingDaysInMonth(new Date());
      setMonthInfo(info);
    }
    fetchInfo();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const salary = parseFloat(salaryStr) || 0;
  const workingDays = monthInfo?.workingDays || 21.75; 
  const multiplier = parseFloat(multiplierStr) || 2.1;

  const baseDailyWage = salary / workingDays;
  const baseHourlyWage = baseDailyWage / 8;

  const currentMultiplier = isHolidayMode ? multiplier : 1;
  const hourlyWage = baseHourlyWage * currentMultiplier;
  const dailyWage = baseDailyWage * currentMultiplier;
  const secondlyWage = hourlyWage / 3600;

  const holidayOvertimeHours = parseFloat(holidayOvertimeHoursStr) || 0;
  const estimatedHolidayPay = holidayOvertimeHours * baseHourlyWage * multiplier;

  const earnings = useMemo(() => {
    if (!isStarted) return { total: 0, regular: 0, ot: 0, allowance: 0 };
    const [startHour, startMinute] = startTimeStr.split(':').map(Number);
    const startTime = new Date(now);
    startTime.setHours(startHour || 9, startMinute || 0, 0, 0);
    if (now < startTime) return { total: 0, regular: 0, ot: 0, allowance: 0 };

    const lunchStart = new Date(now); lunchStart.setHours(12, 0, 0, 0);
    const lunchEnd = new Date(now); lunchEnd.setHours(13, 0, 0, 0);
    const dinnerStart = new Date(now); dinnerStart.setHours(18, 0, 0, 0);
    const dinnerEnd = new Date(now); dinnerEnd.setHours(18, 30, 0, 0);
    const otStart = new Date(now); otStart.setHours(18, 30, 0, 0);

    const calculateOverlap = (from: Date, to: Date, breakStart: Date, breakEnd: Date) => {
      const overlapStart = Math.max(from.getTime(), breakStart.getTime());
      const overlapEnd = Math.min(to.getTime(), breakEnd.getTime());
      return overlapStart < overlapEnd ? Math.floor((overlapEnd - overlapStart) / 1000) : 0;
    };

    if (isHolidayMode) {
      const totalSecs = Math.floor((now.getTime() - startTime.getTime()) / 1000);
      const lunchOverlap = calculateOverlap(startTime, now, lunchStart, lunchEnd);
      const dinnerOverlap = calculateOverlap(startTime, now, dinnerStart, dinnerEnd);
      const effectiveSecs = Math.max(0, totalSecs - lunchOverlap - dinnerOverlap);
      const pay = effectiveSecs * secondlyWage;
      return { total: pay, regular: pay, ot: 0, allowance: 0 };
    } else {
      const evalEndTime = new Date(Math.min(now.getTime(), dinnerStart.getTime()));
      const totalRegularSecs = Math.max(0, Math.floor((evalEndTime.getTime() - startTime.getTime()) / 1000));
      const lunchOverlap = calculateOverlap(startTime, evalEndTime, lunchStart, lunchEnd);
      const effectiveRegularSecs = Math.min(Math.max(0, totalRegularSecs - lunchOverlap), 8 * 3600);
      const regularPay = effectiveRegularSecs * (baseHourlyWage / 3600);
      let otPay = 0, allowance = 0;
      if (now > otStart) {
        const otSecs = Math.floor((now.getTime() - otStart.getTime()) / 1000);
        otPay = (otSecs / 3600) * 15;
        if (otSecs >= 2 * 3600) allowance = 50;
      }
      return { total: regularPay + otPay + allowance, regular: regularPay, ot: otPay, allowance };
    }
  }, [now, secondlyWage, isStarted, startTimeStr, baseHourlyWage, isHolidayMode]);

  const isLunchTime = useMemo(() => now.getHours() === 12, [now]);
  const isDinnerTime = useMemo(() => now.getHours() === 18 && now.getMinutes() < 30, [now]);
  const isNormalOvertime = useMemo(() => !isHolidayMode && (now.getHours() > 18 || (now.getHours() === 18 && now.getMinutes() >= 30)), [now, isHolidayMode]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 font-sans transition-colors duration-500">
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg text-white"><Calculator size={20} /></div>
            <h1 className="font-bold text-lg hidden sm:block">实时工资计算器</h1>
          </div>
          <div className="flex items-center gap-2 bg-slate-100 px-4 py-1.5 rounded-full border border-slate-200">
            <Clock size={16} className="text-blue-600 animate-pulse" />
            <span className="font-mono font-bold text-slate-700">{now.toLocaleTimeString('zh-CN', { hour12: false })}</span>
          </div>
          <button onClick={() => setIsSettingsOpen(true)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"><Settings size={20} /></button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 mt-8 space-y-6">
        <section className={cn("rounded-3xl p-8 text-white shadow-xl relative overflow-hidden transition-all duration-500", isHolidayMode ? "bg-gradient-to-br from-amber-500 to-orange-600" : (isNormalOvertime ? "bg-gradient-to-br from-indigo-800 to-purple-900" : "bg-gradient-to-br from-blue-600 to-indigo-700"))}>
          <div className="absolute top-0 right-0 p-8 opacity-10"><Coins size={120} /></div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between relative z-10 mb-4 gap-2">
            <p className="text-white/90 font-medium">{isStarted ? (isLunchTime ? "当前午休中 (计费暂停)" : isDinnerTime ? "当前晚饭中 (计费暂停)" : isHolidayMode ? `节假日 ${multiplier} 倍计费中` : isNormalOvertime ? "平日夜间加班中" : "正在实时计费...") : "等待打卡开始"}</p>
            <div className="flex flex-wrap gap-2">
              {isLunchTime && isStarted && <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 animate-bounce"><Coffee size={12} /> 午休</span>}
              {isDinnerTime && isStarted && <span className="bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 animate-bounce"><Utensils size={12} /> 晚饭</span>}
            </div>
          </div>
          <div className="text-5xl sm:text-7xl font-bold tracking-tight mb-8 relative z-10 font-mono drop-shadow-md">¥ {earnings.total.toFixed(4)}</div>
          <div className="grid grid-cols-2 gap-4 text-white/80 relative z-10 text-sm">
            <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
              <p className="text-xs mb-1 uppercase tracking-widest opacity-70 text-white">预计日薪 (8h计)</p>
              <p className="text-xl font-bold text-white">¥ {dailyWage.toFixed(2)}</p>
            </div>
            <div className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
              <p className="text-xs mb-1 uppercase tracking-widest opacity-70 text-white">当前时薪</p>
              <p className="text-xl font-bold text-white">¥ {isNormalOvertime ? "15.00" : hourlyWage.toFixed(2)}</p>
            </div>
            {!isHolidayMode && (earnings.ot > 0 || earnings.allowance > 0) && (
              <div className="col-span-2 bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10 flex justify-between items-center mt-2">
                <div><p className="text-xs mb-1 uppercase tracking-widest text-purple-200">平日加班收益</p><p className="text-xl font-bold text-white">¥ {earnings.ot.toFixed(2)}</p></div>
                {earnings.allowance > 0 && <div className="text-right font-bold text-green-400 bg-green-400/20 px-3 py-1 rounded-lg">+50元 补贴</div>}
              </div>
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 space-y-6">
          <div className="flex items-center justify-between pb-6 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold flex items-center gap-2 text-slate-800"><Palmtree className={isHolidayMode ? "text-amber-500" : "text-slate-400"} size={20} />开启节假日模式</h2>
              <p className="text-sm text-slate-500 mt-1">开启后全天按 {multiplier} 倍薪资计算。</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" className="sr-only peer" checked={isHolidayMode} onChange={(e) => setIsHolidayMode(e.target.checked)}/><div className="w-14 h-7 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-amber-500"></div></label>
          </div>
          {!isStarted ? (
            <div className="flex flex-col sm:flex-row items-end gap-4">
              <div className="flex-1 w-full"><label className="block text-sm font-medium text-slate-700 mb-2">设定上班打卡时间</label><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Clock size={18} /></span><input type="time" value={startTimeStr} onChange={(e) => setStartTimeStr(e.target.value)} className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-lg font-medium"/></div></div>
              <button onClick={() => setIsStarted(true)} className={cn("w-full sm:w-auto px-8 py-3.5 text-white rounded-xl flex items-center justify-center gap-2 font-bold active:scale-95 shadow-md", isHolidayMode ? "bg-amber-500 hover:bg-amber-600 shadow-amber-500/20" : "bg-blue-600 hover:bg-blue-700 shadow-blue-600/20")}><Play size={20} /> 开始赚钱</button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100"><div className="flex items-center gap-4 text-slate-600"><div className={cn("p-3 rounded-2xl shadow-inner", isHolidayMode ? "bg-amber-100 text-amber-600" : "bg-blue-100 text-blue-600")}><Clock size={24} /></div><div><div className="text-xs text-slate-400 font-bold uppercase mb-0.5">今日打卡时刻</div><div className="text-slate-900 font-mono font-bold text-2xl">{startTimeStr}</div></div></div><button onClick={() => setIsStarted(false)} className="w-full sm:w-auto px-6 py-3 bg-white border border-slate-200 text-slate-400 rounded-xl flex items-center justify-center gap-2 font-bold hover:bg-red-50 hover:text-red-500 hover:border-red-200 transition-all"><Square size={18} /> 结束计费</button></div>
          )}
        </section>
      </main>

      {isSettingsOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl relative">
            <button onClick={() => setIsSettingsOpen(false)} className="absolute top-6 right-6 text-slate-400 hover:text-slate-700 p-1"><X size={24} /></button>
            <h2 className="text-2xl font-bold mb-8 flex items-center gap-2"><Wallet className="text-blue-500" size={28} />配置您的信息</h2>
            <div className="space-y-6">
              <div><label className="block text-sm font-bold text-slate-700 mb-2">您的月薪 (元)</label><div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-lg">¥</span><input type="number" value={salaryStr} onChange={(e) => setSalaryStr(e.target.value)} className="w-full pl-10 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 font-mono text-xl font-bold" placeholder="10000"/></div></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100"><p className="text-xs font-bold text-slate-500 mb-1">当月计薪天数</p><p className="text-2xl font-black text-slate-800 font-mono">{monthInfo ? `${monthInfo.workingDays}` : '--'}</p></div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100"><p className="text-xs font-bold text-slate-500 mb-1">加班倍数设置</p><div className="flex items-center gap-1"><Percent size={14} className="text-blue-500" /><input type="number" step="0.1" value={multiplierStr} onChange={(e) => setMultiplierStr(e.target.value)} className="w-full bg-transparent font-black text-slate-800 font-mono text-xl focus:outline-none"/></div></div>
              </div>
              <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2 text-amber-600 mb-2"><Palmtree size={20} /><h3 className="font-bold text-sm">节假日加班预估</h3></div>
                <div className="flex justify-between items-end gap-4">
                   <div className="flex-1"><label className="block text-[10px] font-bold text-amber-800 mb-1 uppercase tracking-tighter">计划加班时长 (h)</label><input type="number" value={holidayOvertimeHoursStr} onChange={(e) => setHolidayOvertimeHoursStr(e.target.value)} className="w-full p-2 bg-white border border-amber-200 rounded-lg font-mono font-bold text-amber-900 text-sm"/></div>
                   <div className="text-right flex-1 leading-none"><p className="text-[10px] font-bold text-amber-800 mb-2 uppercase tracking-tighter">预计加班费</p><p className="text-xl font-black text-amber-600 font-mono leading-none">¥ {estimatedHolidayPay.toFixed(2)}</p></div>
                </div>
              </div>
              <button onClick={() => setIsSettingsOpen(false)} className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-600/20 transition-all active:scale-95">保存设置</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
