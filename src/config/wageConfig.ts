/**
 * 工资计算器全局配置文件
 * 您可以在这里统一修改所有的职场规则、休息时间及加班补贴标准
 */

export const WAGE_CONFIG = {
  // 基础工作设置
  base: {
    standardWorkHours: 8,      // 每日标准工作小时数
    defaultSalary: "10000",    // 默认月薪
    defaultStartTime: "09:00", // 默认打卡时间
  },

  // 休息时间设置 (24小时制)
  breaks: [
    {
      name: "午休",
      start: { hour: 12, minute: 0 },
      end: { hour: 13, minute: 0 },
      icon: "Coffee",
    },
    {
      name: "晚饭",
      start: { hour: 18, minute: 0 },
      end: { hour: 18, minute: 30 },
      icon: "Utensils",
    }
  ],

  // 平日加班规则 (非节假日)
  overtime: {
    startHour: 18,             // 加班开始小时
    startMinute: 30,           // 加班开始分钟
    hourlyRate: 15,            // 每小时加班费 (元)
  },

  // 补贴规则
  allowance: {
    enabled: true,
    thresholdHours: 2,         // 加班满多少小时触发补贴
    amount: 50,                // 补贴金额 (元)
    label: "餐补交通补贴",
  },

  // 节假日设置
  holiday: {
    defaultMultiplier: "2.1",  // 默认节假日倍数
  }
};

export type WageConfig = typeof WAGE_CONFIG;
