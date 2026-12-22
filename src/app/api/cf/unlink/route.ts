import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { validateOrigin } from "@/lib/csrf";

export const dynamic = "force-dynamic";

/** DELETE /api/cf/unlink — remove the Codeforces handle from the current user's account */
export async function DELETE(request: NextRequest) {
  if (!validateOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await prisma.user.update({
      where: { email: session.user.email },
      data: {
        cfHandle: null,
        cfRating: null,
        lastCfSync: null,
        lastSyncedSubmissionId: null,
        solvedProblemIds: [],
      } as any,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[cf/unlink] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
