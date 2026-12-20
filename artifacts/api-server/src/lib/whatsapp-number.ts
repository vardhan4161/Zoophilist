// Local mobile numbers belong to the Hyderabad service area.
export function whatsappRecipient(value: string = "") {
  const digits = value.trim().replace(/^\+/, "").replace(/[ ()-]/g, "");
  if (/^[6-9]\d{9}$/.test(digits) && !value.trim().startsWith("+")) return "91" + digits;
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : "";
}
