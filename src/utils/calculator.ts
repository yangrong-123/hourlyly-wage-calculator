import axios from 'axios';
import { getDaysInMonth, isWeekend, format } from 'date-fns';

export interface MonthInfo {
  year: number;
  month: number;
  totalDays: number;
  workingDays: number;
}

/**
 * 获取指定月份的工作日天数
 * 结合周末和 timor.tech 节假日 API
 * API 返回的 type 解读:
 * 0: 工作日
 * 1: 休息日
 * 2: 节假日
 * 3: 调休工作日
 */
export async function getWorkingDaysInMonth(date: Date = new Date()): Promise<MonthInfo> {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const totalDays = getDaysInMonth(date);
  
  let workingDays = 0;
  
  try {
    // 尝试从 API 获取当月所有的调休和节假日安排
    // Timor API 格式: https://timor.tech/api/holiday/year/2026-05
    const monthStr = format(date, 'yyyy-MM');
    const response = await axios.get(`https://timor.tech/api/holiday/year/${monthStr}`);
    
    const holidayData = response.data?.holiday || {};

    for (let day = 1; day <= totalDays; day++) {
      const currentDay = new Date(year, month - 1, day);
      const dateString = format(currentDay, 'MM-dd'); // API key e.g., "05-01"
      
      const isWeekendDay = isWeekend(currentDay);
      const apiInfo = holidayData[dateString];
      
      if (apiInfo) {
        // 如果 API 中有这条记录（即特殊日子）
        if (apiInfo.holiday) {
          // 节假日，不上班
        } else {
          // 不是节假日，且在 API 中，一般是调休补班 (上班)
          workingDays++;
        }
      } else {
        // 如果 API 中没有特殊说明，则按照常规周末判断
        if (!isWeekendDay) {
          workingDays++;
        }
      }
    }
  } catch (error) {
    console.warn('获取节假日API失败，回退到常规周末计算法', error);
    // 回退策略：纯算非周末
    for (let day = 1; day <= totalDays; day++) {
      const currentDay = new Date(year, month - 1, day);
      if (!isWeekend(currentDay)) {
        workingDays++;
      }
    }
  }

  return {
    year,
    month,
    totalDays,
    workingDays
  };
}
