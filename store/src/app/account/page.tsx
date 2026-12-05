import { Account } from "./Account";

export default function AccountPage({ searchParams }: { searchParams: { view?: string; order?: string } }) {
  return <Account orderId={searchParams.order} orders={searchParams.view === "orders"} />;
}
