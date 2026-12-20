// Keep customer details in this tab's memory only. A reload uses the reference alone.
let draft: { ref: string; text: string } | undefined;

export function prepareMessage(b: {
  bookingId: string; customerName: string; customerPhone: string;
  petName: string; petType: string; breed?: string; aggressive?: boolean;
  serviceName: string; preferredDate: string; preferredTime: string;
  address: string; area: string; city: string; mapUrl?: string; notes?: string;
}, price?: number) {
  const text = [
    "Hi Zoophilist, please confirm booking " + b.bookingId,
    "Customer: " + b.customerName + " · " + b.customerPhone,
    "Pet: " + [b.petName, b.petType, b.breed].filter(Boolean).join(" · "),
    b.aggressive && "Please note: aggressive pet",
    "Service: " + b.serviceName + (price != null ? " · ₹" + Number(price).toLocaleString("en-IN") : ""),
    "Requested: " + b.preferredDate + " · " + b.preferredTime,
    "Address: " + [b.address, b.area, b.city].filter(Boolean).join(", "),
    b.mapUrl && "Doorstep pin: " + b.mapUrl,
    b.notes && "Notes: " + b.notes,
  ].filter(Boolean).join("\n");
  draft = { ref: b.bookingId, text };
  const current = draft;
  setTimeout(() => { if (draft === current) draft = undefined; }, 600000);
}

export function bookingMessage(ref: string) {
  return draft?.ref === ref ? draft.text : "Hi Zoophilist, please confirm my booking " + ref;
}

export function whatsappLink(message: string) {
  return "https://wa.me/919515247704?text=" + encodeURIComponent(message);
}
