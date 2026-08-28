import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { generateJournalInsights } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  try {
    // 1. Secure Authentication & Authorization
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const idToken = authHeader.split("Bearer ")[1];
    let decodedToken;
    
    try {
      // Validate the token and get the user's UID (Zero cross-user leakage)
      decodedToken = await adminAuth.verifyIdToken(idToken);
    } catch (authError) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const uid = decodedToken.uid;
    const { content } = await req.json();

    if (!content || typeof content !== "string") {
      return NextResponse.json({ error: "Invalid content" }, { status: 400 });
    }

    // 2. Call Gemini for Analysis (Phase 3 Feature)
    const insights = await generateJournalInsights(content);

    // 3. Securely save to Firestore under the isolated user path
    const docRef = await adminDb.collection("users").doc(uid).collection("journals").add({
      content,
      insights,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, id: docRef.id, insights });
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const idToken = authHeader.split("Bearer ")[1];
    let decodedToken;
    
    try {
      decodedToken = await adminAuth.verifyIdToken(idToken);
    } catch (authError) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const uid = decodedToken.uid;
    
    // Strict isolation: only fetch documents for this user
    const snapshot = await adminDb.collection("users").doc(uid).collection("journals")
      .orderBy("timestamp", "desc")
      .get();
      
    const journals = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    return NextResponse.json({ journals });
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
