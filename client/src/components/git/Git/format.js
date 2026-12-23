const UNITS = [
  ['year', 365 * 86400],
  ['month', 30 * 86400],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];

const relativeTime = new Intl.RelativeTimeFormat('it-IT', { numeric: 'auto' });

export const formatAge = (value) => {
  const seconds = (Date.now() - new Date(value).getTime()) / 1000;
  const unit = UNITS.find(([, size]) => seconds >= size);

  return unit ? relativeTime.format(-Math.floor(seconds / unit[1]), unit[0]) : 'adesso';
};

export const formatDate = (value) =>
  new Date(value).toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' });
