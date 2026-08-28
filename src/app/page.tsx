"use client";

import { useState, useEffect } from "react";
import { auth } from "@/lib/firebase";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, User } from "firebase/auth";
import { PenLine, LogOut, Sparkles, AlertCircle } from "lucide-react";
import styles from "./page.module.css";

type Insight = {
  summary: string;
  mood: string;
  topics: string[];
  followUpQuestion: string;
};

type Journal = {
  id: string;
  content: string;
  timestamp: string;
  insights: Insight;
};

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  
  const [journals, setJournals] = useState<Journal[]>([]);
  const [newEntry, setNewEntry] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
      if (user) {
        fetchJournals(user);
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchJournals = async (currentUser: User) => {
    try {
      const token = await currentUser.getIdToken();
      const res = await fetch("/api/journal", {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.journals) {
        setJournals(data.journals);
      }
    } catch (error) {
      console.error("Failed to fetch journals", error);
    }
  };

  const handleAuth = async (isLogin: boolean) => {
    setAuthError("");
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (error: any) {
      setAuthError(error.message);
    }
  };

  const handleSubmit = async () => {
    if (!newEntry.trim() || !user) return;
    setIsSubmitting(true);
    
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/journal", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ content: newEntry })
      });
      
      const data = await res.json();
      if (data.success) {
        setNewEntry("");
        fetchJournals(user); // Refresh
      } else {
        alert("Failed to save entry: " + data.error);
      }
    } catch (error) {
      console.error(error);
      alert("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div className={styles.authContainer}><div className="loader"></div></div>;

  if (!user) {
    return (
      <main className={styles.authContainer}>
        <div className={`${styles.authCard} glass-panel`}>
          <h1 className={styles.title} style={{textAlign: 'center'}}>Personal Gemini Journal</h1>
          <p style={{textAlign: 'center', color: '#94a3b8'}}>Securely log your thoughts with AI insights.</p>
          
          <div className={styles.authForm}>
            <input 
              type="email" 
              className="input-field" 
              placeholder="Email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input 
              type="password" 
              className="input-field" 
              placeholder="Password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {authError && (
              <div style={{color: 'var(--warning)', fontSize: '0.875rem', display: 'flex', gap: '4px', alignItems: 'center'}}>
                <AlertCircle size={16} /> {authError}
              </div>
            )}
            <div style={{display: 'flex', gap: '1rem', marginTop: '1rem'}}>
              <button className="btn-primary" style={{flex: 1}} onClick={() => handleAuth(true)}>Sign In</button>
              <button className="btn-primary" style={{flex: 1, background: 'rgba(255,255,255,0.1)'}} onClick={() => handleAuth(false)}>Sign Up</button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Gemini Journal</h1>
        <div style={{display: 'flex', alignItems: 'center', gap: '1rem'}}>
          <span style={{fontSize: '0.875rem', color: '#94a3b8'}}>{user.email}</span>
          <button className="btn-primary" style={{background: 'rgba(255,255,255,0.1)'}} onClick={() => signOut(auth)}>
            <LogOut size={18} /> Sign Out
          </button>
        </div>
      </header>

      <div className={styles.mainLayout}>
        <section className={styles.editorSection}>
          <div className="glass-panel">
            <h2 style={{marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px'}}>
              <PenLine size={20} className={styles.title} /> Write an Entry
            </h2>
            <textarea 
              className={`input-field ${styles.editor}`}
              placeholder="What's on your mind today?"
              value={newEntry}
              onChange={(e) => setNewEntry(e.target.value)}
            />
            <div style={{display: 'flex', justifyContent: 'flex-end', marginTop: '1rem'}}>
              <button 
                className="btn-primary" 
                onClick={handleSubmit} 
                disabled={isSubmitting || !newEntry.trim()}
              >
                {isSubmitting ? <div className="loader"></div> : <><Sparkles size={18} /> Process with Gemini</>}
              </button>
            </div>
          </div>
        </section>

        <aside className={styles.historySection}>
          <h3 style={{marginBottom: '1rem'}}>Recent Entries</h3>
          <div style={{display: 'flex', flexDirection: 'column', gap: '1rem'}}>
            {journals.length === 0 ? (
              <p style={{color: '#94a3b8', fontSize: '0.875rem'}}>No entries yet. Start writing!</p>
            ) : (
              journals.map(journal => (
                <div key={journal.id} className="glass-panel" style={{padding: '1rem'}}>
                  <div className={styles.journalEntry}>
                    <span className={styles.entryDate}>{new Date(journal.timestamp).toLocaleString()}</span>
                    <p className={styles.entryContent}>{journal.content}</p>
                  </div>
                  
                  {journal.insights && (
                    <div className={styles.insights}>
                      <div className={styles.insightHeader}>
                        <Sparkles size={16} /> AI Insights
                      </div>
                      <p style={{fontSize: '0.875rem', color: '#e2e8f0'}}>{journal.insights.summary}</p>
                      
                      <div style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
                        <span style={{fontSize: '0.75rem', color: '#94a3b8'}}>Mood:</span>
                        <span className={styles.badge} style={{color: '#60a5fa'}}>{journal.insights.mood}</span>
                      </div>
                      
                      <div className={styles.tags}>
                        {journal.insights.topics.map((topic, i) => (
                          <span key={i} className={styles.badge}>{topic}</span>
                        ))}
                      </div>
                      
                      <div className={styles.question}>
                        "{journal.insights.followUpQuestion}"
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
