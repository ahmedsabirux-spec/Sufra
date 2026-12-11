import { useStore } from './store.tsx'

// Urdu coverage: website navigation + hero + calls to action, app navigation, statuses and meal cards — the surfaces
// a first-time donor meets. Forms and operational screens stay in English in this build (noted in README).
const UR: Record<string, string> = {
  'Explore meals': 'کھانے دیکھیں',
  'How it works': 'طریقہ کار',
  Organizations: 'ادارے',
  'Our impact': 'ہمارا اثر',
  'Contribute meals': 'کھانا دیں',
  'For organizations': 'اداروں کے لیے',
  'Sign in': 'سائن اِن',
  'Try the demo': 'ڈیمو آزمائیں',
  'Every table is set': 'ہر دسترخوان',
  together: 'مل کر سجتا ہے',
  heroLead: 'مساجد اور کمیونٹی کچن بتاتے ہیں کہ افطار کے کتنے کھانے درکار ہیں۔ آپ اس میں سے کچھ حصہ دیں — دس ڈبے ہوں یا سو — اور ہم آپ کو دکھائیں گے کہ کھانا دسترخوان تک کب پہنچا۔',
  'Goodness is better when shared.': 'نیکی بانٹنے سے بڑھتی ہے۔',
  'still needed': 'ابھی درکار',
  'meals still needed': 'کھانے ابھی درکار',
  of: 'میں سے',
  Home: 'ہوم',
  Explore: 'تلاش',
  'My giving': 'میرا عطیہ',
  Impact: 'اثر',
  Profile: 'پروفائل',
  Overview: 'جائزہ',
  Requests: 'درخواستیں',
  Contributions: 'عطیات',
  Distribution: 'تقسیم',
  Tasks: 'کام',
  Verification: 'تصدیق',
  Issues: 'مسائل',
  'Awaiting review': 'جائزے کا منتظر',
  'Question asked': 'سوال پوچھا گیا',
  Accepted: 'منظور',
  Declined: 'نامنظور',
  Cancelled: 'منسوخ',
  Received: 'وصول ہوا',
  'Not received': 'وصول نہیں ہوا',
  Open: 'کھلی',
  Urgent: 'فوری',
  'Fully pledged': 'مکمل وعدہ',
  Fulfilled: 'پوری ہو گئی',
  Delivered: 'پہنچ گیا',
  Verified: 'تصدیق شدہ',
  Today: 'آج',
  Tomorrow: 'کل',
  'Demo environment': 'ڈیمو ماحول',
  'Sample data': 'نمونہ ڈیٹا',
}

export function useT() {
  const { lang } = useStore()
  return (s: string) => (lang === 'ur' && UR[s] ? UR[s] : s === 'heroLead' ? '' : s)
}
