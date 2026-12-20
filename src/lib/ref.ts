// Reference data shared by seed, forms and reports. Labels live in the i18n
// dictionaries under prov.*, dist.*, dtype.*, htype.*, stream.*.

export const PROVINCES = [
  'northern', 'north_central', 'north_western', 'central', 'eastern', 'western', 'sabaragamuwa', 'uva', 'southern',
] as const;

export const DISTRICT_PROVINCE: Record<string, (typeof PROVINCES)[number]> = {
  colombo: 'western', gampaha: 'western', kalutara: 'western',
  kandy: 'central', matale: 'central', nuwara_eliya: 'central',
  galle: 'southern', matara: 'southern', hambantota: 'southern',
  jaffna: 'northern', kilinochchi: 'northern', mannar: 'northern', vavuniya: 'northern', mullaitivu: 'northern',
  batticaloa: 'eastern', ampara: 'eastern', trincomalee: 'eastern',
  kurunegala: 'north_western', puttalam: 'north_western',
  anuradhapura: 'north_central', polonnaruwa: 'north_central',
  badulla: 'uva', monaragala: 'uva',
  ratnapura: 'sabaragamuwa', kegalle: 'sabaragamuwa',
};
export const DISTRICTS = Object.keys(DISTRICT_PROVINCE);

export const DIGITAL_TYPES = ['social', 'streaming', 'ads', 'cloud', 'marketplace', 'apps', 'travel'] as const;
export const HOTEL_TYPES = ['hotel', 'resort', 'boutique', 'villa', 'guesthouse'] as const;

export const DIGITAL_STREAMS = ['advertising', 'subscriptions', 'commissions', 'cloud_software', 'in_app', 'other'] as const;
export const HOTEL_STREAMS = ['rooms', 'fnb', 'other'] as const;

export const COUNTRIES = ['LK', 'US', 'IE', 'SG', 'JP', 'SE', 'NL', 'DE', 'IN', 'AE', 'GB', 'AU', 'KR', 'FR', 'CA'];

export const AUDIT_STAGES = ['planned', 'fieldwork', 'review', 'closed'] as const;
