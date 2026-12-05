import { Account } from "./Account";

export default function AccountPage({ searchParams }: { searchParams: { view?: string; order?: string } }) {
  return <Account receipts={Boolean(process.env.RESEND_API_KEY)} orderId={searchParams.order} orders={searchParams.view === "orders"} />;
}
