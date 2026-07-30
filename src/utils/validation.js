export const isValidIndianPhone = (phone) => /^(?:\+91[\s-]?)?[6-9]\d{9}$/.test(phone.trim());
