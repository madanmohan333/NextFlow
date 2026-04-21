import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { WorkflowBuilder } from "@/components/workflow/workflow-builder";

export default async function DashboardPage() {
  const user = await currentUser();
  if (!user) {
    redirect("/sign-in");
  }

  return <WorkflowBuilder />;
}
