export const compatibilityTable = {
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'A-': ['A-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  'AB-': ['A-', 'B-', 'AB-', 'O-'],
  'O+': ['O+', 'O-'],
  'O-': ['O-']
};

export const getCompatibleGroups = (recipientGroup) => {
  return compatibilityTable[recipientGroup] || [];
};

export const isCompatible = (donorGroup, recipientGroup) => {
  const compatible = getCompatibleGroups(recipientGroup);
  return compatible.includes(donorGroup);
};
