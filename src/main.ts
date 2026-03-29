import { open } from "sqlite";
import sqlite3 from "sqlite3";

import { createSchema } from "./schema";
import { findOrdersByStatus } from "./queries/order_queries";
import { sendSlackMessage } from "./slack";

async function main() {
  const db = await open({
    filename: "ecommerce.db",
    driver: sqlite3.Database,
  });

  await createSchema(db, false);

  const stalePendingOrders = (await findOrdersByStatus(db, "pending")).filter(
    (o: any) => o.days_since_created > 3,
  );

  for (const order of stalePendingOrders) {
    const days = order.days_since_created.toFixed(1);
    const message =
      `*Pending order needs follow-up* — Order #${order.order_id} has been pending for ${days} days.\n` +
      `Customer: ${order.customer_name} | Phone: ${order.phone}`;
    await sendSlackMessage("#order-alerts", message);
  }
}

main();
