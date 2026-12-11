export function bdt(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  return "৳" + v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}
export function dateFmt(d: string | Date) {
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
}
export function dateTimeFmt(d: string | Date) {
  return new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
}
export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "Order placed", confirmed: "Confirmed", processing: "Being prepared", shipped: "Shipped",
  delivered: "Delivered", cancelled: "Cancelled", return_requested: "Return requested", returned: "Returned",
};
export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  unpaid: "Unpaid", pending: "Awaiting payment", paid: "Paid", failed: "Payment failed", refunded: "Refunded", partially_refunded: "Partially refunded",
};
export const BD_DISTRICTS = ["Bagerhat","Bandarban","Barguna","Barishal","Bhola","Bogura","Brahmanbaria","Chandpur","Chapai Nawabganj","Chattogram","Chuadanga","Cox's Bazar","Cumilla","Dhaka","Dinajpur","Faridpur","Feni","Gaibandha","Gazipur","Gopalganj","Habiganj","Jamalpur","Jashore","Jhalokathi","Jhenaidah","Joypurhat","Khagrachhari","Khulna","Kishoreganj","Kurigram","Kushtia","Lakshmipur","Lalmonirhat","Madaripur","Magura","Manikganj","Meherpur","Moulvibazar","Munshiganj","Mymensingh","Naogaon","Narail","Narayanganj","Narsingdi","Natore","Netrokona","Nilphamari","Noakhali","Pabna","Panchagarh","Patuakhali","Pirojpur","Rajbari","Rajshahi","Rangamati","Rangpur","Satkhira","Shariatpur","Sherpur","Sirajganj","Sunamganj","Sylhet","Tangail","Thakurgaon"];
