import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

const DOCS_DIR = 'D:/1-SPLICER/9-CODIGO/2-music/01-ABLETON/ABLETON_XML_REFERENCE';

const DOC_META: Record<string, { title: string; category: string; status: 'done' | 'pending'; description: string }> = {
  '00_OVERVIEW.md':       { title: 'Overview', category: 'estrutura', status: 'done', description: 'Inventário completo do Golden Reference — 27 tracks, 110k nós, 1108 tipos' },
  '01_LIVESET.md':        { title: 'LiveSet Root', category: 'estrutura', status: 'done', description: 'AbletonProject attrs, 65 campos LiveSet, Transport, Scenes, GroovePool, template mínimo' },
  '02_TRACKS.md':         { title: 'Tracks', category: 'estrutura', status: 'done', description: 'MidiTrack, AudioTrack, GroupTrack, ReturnTrack, MasterTrack — hierarquia flat por TrackGroupId' },
  '03_MIDI_TRACK.md':     { title: 'MIDI Track', category: 'estrutura', status: 'done', description: '24 campos obrigatórios, DeviceChain, Mixer, MainSequencer, FreezeSequencer' },
  '04_AUDIO_TRACK.md':    { title: 'Audio Track', category: 'estrutura', status: 'done', description: 'AudioClip 49 campos, SampleRef/FileRef, WarpMode, MonitoringEnum, Fades' },
  '05_CLIP_SLOTS.md':     { title: 'Clip Slots', category: 'clips', status: 'done', description: 'ClipSlotList, Scene, Locators, GroupTrackSlot, ViewStates, Grid — Session View completo' },
  '06_DEVICECHAIN.md':    { title: 'Device Chain', category: 'devices', status: 'done', description: 'Outer/Inner chain, Routing, Devices — PluginDevice, OriginalSimpler, Racks' },
  '07_MIXER.md':          { title: 'Mixer', category: 'mixer', status: 'done', description: 'Volume, Pan, Sends, Speaker — escala linear→dB, AutomationTarget IDs' },
  '08_CLIPS.md':          { title: 'MIDI Clips', category: 'clips', status: 'done', description: '38 campos MidiClip, Loop semântica, Session vs Arrangement, FollowAction' },
  '09_MIDI_NOTES.md':     { title: 'MIDI Notes', category: 'clips', status: 'done', description: 'KeyTrack, MidiNoteEvent — 8 atributos, NoteIdGenerator, PerNoteEventStore/MPE' },
  '11_AUTOMATION.md':     { title: 'Automation', category: 'automation', status: 'done', description: 'AutomationEnvelopes, EnvelopeTarget, FloatEvent/BoolEvent/EnumEvent, PointeeId→AutomationTarget' },
  'ABLETON_ENTITY_MAP.json': { title: 'Entity Map', category: 'meta', status: 'done', description: '1108 tipos de nós, 110.735 nós totais — inventário JSON completo' },
};

const CATEGORY_ORDER = ['estrutura', 'clips', 'mixer', 'devices', 'automation', 'meta'];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const docName = searchParams.get('doc');

  // Return single doc content
  if (docName) {
    const safeName = path.basename(docName);
    const filePath = path.join(DOCS_DIR, safeName);
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: 'not found' }, { status: 404 });
    }
    const content = fs.readFileSync(filePath, 'utf-8');
    return NextResponse.json({ name: safeName, content });
  }

  // Return doc list with stats
  if (!fs.existsSync(DOCS_DIR)) {
    return NextResponse.json({ error: 'DOCS_DIR not found', path: DOCS_DIR }, { status: 500 });
  }

  const KNOWN_FILES = new Set(Object.keys(DOC_META));
  const files = fs.readdirSync(DOCS_DIR).filter(f => KNOWN_FILES.has(f));

  const docs = files.map(f => {
    const meta = DOC_META[f];
    const filePath = path.join(DOCS_DIR, f);
    const stat = fs.statSync(filePath);
    const lines = f.endsWith('.md') ? fs.readFileSync(filePath, 'utf-8').split('\n').length : 0;
    return {
      name: f,
      title: meta?.title ?? f.replace(/^\d+_/, '').replace(/\.(md|json)$/, ''),
      category: meta?.category ?? 'outro',
      status: meta?.status ?? (files.includes(f) ? 'done' : 'pending'),
      description: meta?.description ?? '',
      lines,
      size: stat.size,
      mtime: stat.mtime.toISOString(),
    };
  });

  // Add pending docs not yet created
  const existingNames = new Set(files);
  for (const [name, meta] of Object.entries(DOC_META)) {
    if (!existingNames.has(name)) {
      docs.push({ name, title: meta.title, category: meta.category, status: 'pending', description: meta.description, lines: 0, size: 0, mtime: '' });
    }
  }

  docs.sort((a, b) => {
    const ca = CATEGORY_ORDER.indexOf(a.category);
    const cb = CATEGORY_ORDER.indexOf(b.category);
    if (ca !== cb) return ca - cb;
    return a.name.localeCompare(b.name);
  });

  const done = docs.filter(d => d.status === 'done').length;
  const total = Object.keys(DOC_META).length;

  return NextResponse.json({ docs, stats: { done, total, totalLines: docs.reduce((s, d) => s + d.lines, 0) } });
}
