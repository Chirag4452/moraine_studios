import { redirect } from "next/navigation";

export default function DemoReceipt({ searchParams }: { searchParams: { order?: string } }) {
  const query = new URLSearchParams({ view: "orders" });
  if (searchParams.order) query.set("order", searchParams.order);
  redirect("/account?" + query.toString());
}
