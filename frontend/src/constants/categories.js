export const PART_CATEGORIES = [
  'Bearings',
  'Motors',
  'Sensors',
  'Belts',
  'Valves',
  'Electrical Components',
  'Pumps',
  'Mechanical Components',
  'Other',
];

export const PART_VISIBILITY = {
  PUBLIC: 'PUBLIC',
  NETWORK_ONLY: 'NETWORK_ONLY',
  PRIVATE: 'PRIVATE',
};

export const PART_VISIBILITY_LABELS = {
  [PART_VISIBILITY.PUBLIC]: 'Public',
  [PART_VISIBILITY.NETWORK_ONLY]: 'Network-only',
  [PART_VISIBILITY.PRIVATE]: 'Private',
};

export const PART_AVAILABILITY = {
  AVAILABLE: 'AVAILABLE',
  LOW_STOCK: 'LOW_STOCK',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
};

export const PART_AVAILABILITY_LABELS = {
  [PART_AVAILABILITY.AVAILABLE]: 'Available',
  [PART_AVAILABILITY.LOW_STOCK]: 'Low Stock',
  [PART_AVAILABILITY.OUT_OF_STOCK]: 'Out of Stock',
};
