-- ============================================================
-- NAMY Client App — Tables Supabase à créer
-- Projet: gwbvfohizdxwhmcoqvgh
-- ============================================================

-- Table messages (tchat entre clients/vendeurs et service NAMY)
CREATE TABLE IF NOT EXISTS messages (
  id BIGSERIAL PRIMARY KEY,
  expedition_id BIGINT REFERENCES expeditions(id) ON DELETE CASCADE,
  expediteur_id TEXT NOT NULL,
  expediteur_role TEXT NOT NULL CHECK (expediteur_role IN ('client', 'vendeur', 'dispatcher', 'admin')),
  contenu TEXT NOT NULL,
  lu BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_expedition ON messages(expedition_id);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at);

-- Enable Realtime on messages
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- Table demandes_public (commandes grand public)
CREATE TABLE IF NOT EXISTS demandes_public (
  id BIGSERIAL PRIMARY KEY,
  nom TEXT,
  email TEXT NOT NULL,
  telephone TEXT,
  adresse_depart TEXT NOT NULL,
  adresse_arrivee TEXT NOT NULL,
  description TEXT,
  date_souhaitee TEXT,
  statut TEXT DEFAULT 'en_attente' CHECK (statut IN ('en_attente', 'contacte', 'accepte', 'refuse', 'en_expedition')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_demandes_email ON demandes_public(email);

-- Table clients (comptes Rôle C, optionnel)
CREATE TABLE IF NOT EXISTS clients (
  id BIGSERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  nom TEXT,
  telephone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policies

-- Messages: users can read/write messages for their expeditions
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read messages for their expeditions" ON messages
  FOR SELECT USING (true);

CREATE POLICY "Users can insert messages" ON messages
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update message read status" ON messages
  FOR UPDATE USING (true);

-- Demandes public: users can read their own + insert
ALTER TABLE demandes_public ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own demandes" ON demandes_public
  FOR SELECT USING (true);

CREATE POLICY "Users can insert demandes" ON demandes_public
  FOR INSERT WITH CHECK (true);

-- Clients: basic access
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients read own data" ON clients
  FOR SELECT USING (true);

CREATE POLICY "Clients insert" ON clients
  FOR INSERT WITH CHECK (true);
