// Store administration: live alerts & automation settings, HR (staff files,
// contracts), rota / absences / overtime, performance, incidents and
// interventions (staff dispatched in 3D), security, audit journal.
import { useState } from 'react'
import { clockLabel, sim } from '../../world/sim'
import { useBiz, empName } from '../../biz/store'
import { ROLES, SHIFTS, dayDate, dayLabel } from '../../biz/seed'
import { WEATHER, computeAlerts, dispatchIncident, resolveIncident, setWeather, staffOnDuty } from '../../biz/engine'
import { announce } from '../../audio/engine'
import { Events, Security as SecurityBoard, SimControls, useTick } from '../Dashboard'
import { Icon } from '../icons'
import { Badge, Btn, Card, DataTable, Dialog, Field, RankBars, Select, Stat, eur0, inputCls, num } from './kit'

const ROLE_OPTS = Object.entries(ROLES).map(([k, r]) => [k, r.label])
const roleLabel = (k) => ROLES[k]?.label ?? k
const DAYS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
const SHIFT_LABEL = { matin: 'Matin 6h–14h', jour: 'Journée 9h–17h', soir: 'Soir 13h–21h', nuit: 'Nuit 21h–6h' }
const LEVEL = { critical: ['red', 'ShieldAlert'], warning: ['amber', 'AlertTriangle'], info: ['blue', 'Info'] }

export function Alerts({ go, compact }) {
  useTick(2000)
  const b = useBiz()
  const alerts = computeAlerts(b)
  const list = compact ? alerts.slice(0, 6) : alerts
  return (
    <Card title={`Alertes automatiques (${alerts.length})`} icon="BellRing">
      <ul className="space-y-2">
        {list.map((a) => (
          <li key={a.key} className="flex items-center gap-3 rounded-xl p-2.5 ring-1 ring-slate-200">
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${a.level === 'critical' ? 'bg-red-50 text-crf-red' : a.level === 'warning' ? 'bg-amber-50 text-amber-700' : 'bg-crf-sky text-crf-blue'}`}><Icon name={LEVEL[a.level][1]} className="h-4 w-4" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase text-slate-500">{a.kind}</p>
              <p className="truncate text-sm font-semibold text-slate-900">{a.text}</p>
            </div>
            {go && <Btn small kind="ghost" icon="ArrowRight" title="Ouvrir" onClick={() => go(a.action)} />}
            <Btn small kind="ghost" icon="Check" title="Marquer comme traitée" onClick={() => b.ack(a.key)} />
          </li>
        ))}
        {!alerts.length && <li className="flex items-center gap-2 py-4 text-sm text-emerald-700"><Icon name="CheckCircle2" className="h-5 w-5" /> Aucune alerte — tout est sous contrôle.</li>}
      </ul>
    </Card>
  )
}

export function Overview({ go }) {
  useTick(1000)
  const settings = useBiz((s) => s.settings)
  const setting = useBiz((s) => s.setting)
  const incidents = useBiz((s) => s.incidents)
  const employees = useBiz((s) => s.employees)
  const [msg, setMsg] = useState('')
  const W = sim.weather || {}
  const duty = staffOnDuty()
  const AUTOS = [
    ['autoReplenish', 'Réapprovisionnement automatique (bons de commande)'],
    ['autoDispatch', 'Envoi automatique des équipes sur incident'],
    ['autoMarkdown', 'Démarque anti-gaspi automatique (DLC J-1)'],
    ['autoLanes', 'Ouverture automatique des caisses selon l’affluence'],
    ['weatherAuto', 'Météo dynamique automatique'],
  ]
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon={sim.time >= 8.5 && sim.time < 21 ? 'Store' : 'Lock'} tone={sim.time >= 8.5 && sim.time < 21 ? 'green' : 'slate'} label="Magasin" value={sim.time >= 8.5 && sim.time < 21 ? 'Ouvert' : 'Fermé'} sub={`${clockLabel()} · 8h30–21h00`} />
        <Stat icon="Users" label="Personnel présent" value={`${duty.length} / ${employees.length}`} sub={`${sim.maxLanes} caisses possibles`} />
        <Stat icon="Wrench" tone="amber" label="Incidents ouverts" value={incidents.filter((i) => i.status !== 'Résolu').length} sub={`${incidents.filter((i) => i.status === 'En cours').length} intervention(s) en cours`} />
        <Stat icon={WEATHER[W.type]?.icon || 'Sun'} label="Météo" value={WEATHER[W.type]?.label || '—'} sub={`vent ${Math.round((W.wind || 0) * 60)} km/h`} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Alerts go={go} compact />
        <Card title="Automatisations" icon="Settings">
          <ul className="space-y-2">
            {AUTOS.map(([k, l]) => (
              <li key={k}>
                <label className="flex items-center justify-between gap-3 rounded-xl p-2.5 text-sm font-semibold ring-1 ring-slate-200">
                  {l}
                  <input type="checkbox" checked={!!settings[k]} onChange={(e) => setting(k, e.target.checked)} className="h-5 w-5 accent-crf-blue" />
                </label>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Météo & ambiance sonore" icon="CloudSun">
          <div className="flex flex-wrap gap-2">
            {Object.entries(WEATHER).map(([k, w]) => (
              <Btn key={k} small kind={W.type === k ? 'primary' : 'ghost'} icon={w.icon} onClick={() => (setWeather(k), setting('weatherAuto', false))}>{w.label}</Btn>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[['music', 'Musique d’ambiance'], ['ambience', 'Ambiance (clients, pluie, vent)'], ['announcements', 'Annonces micro'], ['sfx', 'Effets (caddies, scanners, portes)']].map(([k, l]) => (
              <Field key={k} label={`${l} — ${Math.round(settings[k] * 100)} %`}>
                <input type="range" min="0" max="1" step="0.05" value={settings[k]} onChange={(e) => setting(k, +e.target.value)} className="w-full accent-crf-blue" />
              </Field>
            ))}
          </div>
        </Card>
        <Card title="Annonce micro" icon="Megaphone">
          <form className="flex gap-2" onSubmit={(e) => (e.preventDefault(), msg && (announce(msg), setMsg('')))}>
            <input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Message diffusé dans tout le magasin…" aria-label="Texte de l’annonce" className={inputCls} />
            <Btn type="submit" icon="Megaphone">Diffuser</Btn>
          </form>
          <div className="mt-2 flex flex-wrap gap-1">
            {['Un hôte de caisse est demandé en caisse centrale, merci.', 'Ouverture d’une caisse supplémentaire.', 'Promotion exceptionnelle au rayon boucherie pendant une heure !'].map((t) => <Btn key={t} small kind="ghost" onClick={() => announce(t)}>{t.slice(0, 34)}…</Btn>)}
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3"><SimControls /></div>
        </Card>
      </div>
    </div>
  )
}

// ---------------- HR ----------------
function EmployeeForm({ emp, onClose }) {
  const save = useBiz((s) => s.saveEmployee)
  const [e, setE] = useState(emp || { first: '', last: '', role: 'employe', dept: 'Magasin', contract: 'CDI', start: new Date().toLocaleDateString('fr-FR'), end: null, hours: 35, salary: 1900, email: '', phone: '', rating: 4, shift: 'jour', restDays: [0, 3] })
  const set = (k, v) => setE((x) => ({ ...x, [k]: v }))
  return (
    <Dialog title={emp ? `${emp.first} ${emp.last}` : 'Nouveau salarié'} onClose={onClose} wide>
      <form className="grid gap-3 sm:grid-cols-3" onSubmit={(ev) => (ev.preventDefault(), save({ ...e, dept: ROLES[e.role]?.dept || e.dept }), onClose())}>
        <Field label="Prénom"><input required value={e.first} onChange={(x) => set('first', x.target.value)} className={inputCls} /></Field>
        <Field label="Nom"><input required value={e.last} onChange={(x) => set('last', x.target.value)} className={inputCls} /></Field>
        <Field label="Poste"><Select value={e.role} onChange={(v) => set('role', v)} options={ROLE_OPTS} /></Field>
        <Field label="Contrat"><Select value={e.contract} onChange={(v) => set('contract', v)} options={['CDI', 'CDD', 'Intérim', 'Alternance', 'Saisonnier']} /></Field>
        <Field label="Début"><input value={e.start} onChange={(x) => set('start', x.target.value)} className={inputCls} /></Field>
        <Field label="Fin (CDD)"><input value={e.end || ''} onChange={(x) => set('end', x.target.value || null)} className={inputCls} /></Field>
        <Field label="Heures / semaine"><input type="number" value={e.hours} onChange={(x) => set('hours', +x.target.value)} className={inputCls} /></Field>
        <Field label="Salaire brut mensuel (€)"><input type="number" value={e.salary} onChange={(x) => set('salary', +x.target.value)} className={inputCls} /></Field>
        <Field label="Équipe"><Select value={e.shift} onChange={(v) => set('shift', v)} options={Object.entries(SHIFT_LABEL)} /></Field>
        <Field label="E-mail"><input value={e.email} onChange={(x) => set('email', x.target.value)} className={inputCls} /></Field>
        <Field label="Téléphone"><input value={e.phone} onChange={(x) => set('phone', x.target.value)} className={inputCls} /></Field>
        <fieldset className="sm:col-span-3">
          <legend className="text-xs font-semibold text-slate-600">Jours de repos</legend>
          <div className="mt-1 flex flex-wrap gap-1">
            {DAYS.map((d, i) => (
              <label key={d} className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold ring-1 ${e.restDays?.includes(i) ? 'bg-crf-blue text-white ring-crf-blue' : 'ring-slate-200'}`}>
                <input type="checkbox" className="sr-only" checked={!!e.restDays?.includes(i)} onChange={(x) => set('restDays', x.target.checked ? [...(e.restDays || []), i] : e.restDays.filter((r) => r !== i))} />
                {d}
              </label>
            ))}
          </div>
        </fieldset>
        {emp && (
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs sm:col-span-3 sm:grid-cols-5">
            <p>Tâches <strong className="block text-base">{emp.kpi.tasks}</strong></p>
            <p>Clients servis <strong className="block text-base">{emp.kpi.customers}</strong></p>
            <p>Incidents traités <strong className="block text-base">{emp.kpi.incidents}</strong></p>
            <p>Ponctualité <strong className="block text-base">{emp.kpi.punctuality} %</strong></p>
            <p>Évaluation <strong className="block text-base">{emp.rating}/5</strong></p>
          </div>
        )}
        <div className="flex justify-end gap-2 sm:col-span-3"><Btn kind="ghost" onClick={onClose}>Annuler</Btn><Btn type="submit" icon="Check">Enregistrer</Btn></div>
      </form>
    </Dialog>
  )
}

export function Staff() {
  useTick(5000)
  const employees = useBiz((s) => s.employees)
  const [edit, setEdit] = useState(null)
  const onDuty = new Set(staffOnDuty().map((e) => e.id))
  const payroll = employees.reduce((a, e) => a + e.salary, 0)
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon="Users" label="Effectif" value={employees.length} sub={`${onDuty.size} en poste maintenant`} />
        <Stat icon="Briefcase" label="CDI" value={employees.filter((e) => e.contract === 'CDI').length} sub={`${employees.filter((e) => e.contract !== 'CDI').length} autres contrats`} />
        <Stat icon="Wallet" label="Masse salariale brute" value={eur0(payroll)} sub={`chargée ≈ ${eur0(payroll * 1.42)} / mois`} />
        <Stat icon="CalendarClock" tone="amber" label="Fins de contrat" value={employees.filter((e) => e.end).length} sub="CDD / intérim" />
      </div>
      <DataTable
        title="Dossiers du personnel"
        icon="Contact"
        name="personnel"
        actions={<Btn small icon="Plus" onClick={() => setEdit({})}>Nouveau salarié</Btn>}
        filters={[{ key: 'role', label: 'Poste', options: ROLE_OPTS }, { key: 'contract', label: 'Contrat', options: ['CDI', 'CDD', 'Intérim', 'Alternance', 'Saisonnier'] }, { key: 'shift', label: 'Équipe', options: Object.entries(SHIFT_LABEL) }]}
        rows={employees}
        cols={[
          { key: 'id', label: 'Matricule', render: (v) => <span className="font-mono text-xs">{v}</span> },
          { key: (e) => `${e.first} ${e.last}`, label: 'Nom', render: (v, e) => <span className="inline-flex items-center gap-1.5 font-semibold">{onDuty.has(e.id) && <span className="h-2 w-2 rounded-full bg-emerald-500" title="En poste" />}{v}</span> },
          { key: (e) => roleLabel(e.role), label: 'Poste' },
          { key: 'contract', label: 'Contrat', render: (v) => <Badge tone={v === 'CDI' ? 'green' : 'blue'}>{v}</Badge> },
          { key: 'hours', label: 'H/sem', align: 'right' },
          { key: 'salary', label: 'Brut', align: 'right', fmt: eur0 },
          { key: (e) => SHIFT_LABEL[e.shift], label: 'Équipe' },
          { key: 'phone', label: 'Téléphone' },
          { label: '', render: (_, e) => <Btn small kind="ghost" icon="Pencil" title="Ouvrir le dossier" onClick={() => setEdit(e)} /> },
        ]}
      />
      {edit && <EmployeeForm emp={edit.id ? edit : null} onClose={() => setEdit(null)} />}
    </div>
  )
}

function AbsenceForm({ onClose }) {
  const employees = useBiz((s) => s.employees)
  const save = useBiz((s) => s.saveAbsence)
  const [a, setA] = useState({ empId: employees[0].id, type: 'Congé payé', from: sim.day + 1, to: sim.day + 3, note: '' })
  return (
    <Dialog title="Demande d’absence / congé" onClose={onClose}>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => (e.preventDefault(), save(a), onClose())}>
        <Field label="Salarié" className="sm:col-span-2"><Select value={a.empId} onChange={(v) => setA({ ...a, empId: v })} options={employees.map((e) => [e.id, `${e.first} ${e.last} — ${roleLabel(e.role)}`])} /></Field>
        <Field label="Type"><Select value={a.type} onChange={(v) => setA({ ...a, type: v })} options={['Congé payé', 'RTT', 'Maladie', 'Formation', 'Congé sans solde', 'Événement familial']} /></Field>
        <div />
        <Field label={`Du (${dayLabel(a.from)})`}><input type="number" value={a.from - sim.day} onChange={(e) => setA({ ...a, from: sim.day + +e.target.value })} className={inputCls} aria-describedby="jrel" /></Field>
        <Field label={`Au (${dayLabel(a.to)})`}><input type="number" value={a.to - sim.day} onChange={(e) => setA({ ...a, to: sim.day + +e.target.value })} className={inputCls} /></Field>
        <p id="jrel" className="text-xs text-slate-500 sm:col-span-2">Jours relatifs à aujourd’hui (0 = aujourd’hui).</p>
        <div className="flex justify-end gap-2 sm:col-span-2"><Btn kind="ghost" onClick={onClose}>Annuler</Btn><Btn type="submit" icon="Check">Enregistrer</Btn></div>
      </form>
    </Dialog>
  )
}

export function Planning() {
  useTick(5000)
  const employees = useBiz((s) => s.employees)
  const absences = useBiz((s) => s.absences)
  const overtime = useBiz((s) => s.overtime)
  const { setAbsence, setOvertime, setShift, saveOvertime } = useBiz.getState()
  const [role, setRole] = useState('cashier')
  const [dlg, setDlg] = useState(false)
  const week = Array.from({ length: 7 }, (_, i) => sim.day + i)
  const absentOn = (id, day) => absences.find((a) => a.empId === id && a.status === 'Approuvé' && day >= a.from && day <= a.to)
  const list = employees.filter((e) => !role || e.role === role)
  return (
    <div className="space-y-4">
      <Card title="Planning de la semaine" icon="Calendar" actions={<Select value={role} onChange={setRole} options={[['', 'Tous les postes'], ...ROLE_OPTS]} className="w-auto" />}>
        <div className="-mx-4 overflow-x-auto px-4">
          <table className="w-full min-w-[760px] text-xs">
            <thead>
              <tr className="text-left text-[11px] uppercase text-slate-500">
                <th className="px-2 py-2">Salarié</th>
                <th className="px-2 py-2">Équipe</th>
                {week.map((d) => <th key={d} className={`px-1 py-2 text-center ${d === sim.day ? 'text-crf-blue' : ''}`}>{DAYS[dayDate(d).getDay()]} {dayLabel(d)}</th>)}
              </tr>
            </thead>
            <tbody>
              {list.map((e) => (
                <tr key={e.id} className="border-t border-slate-100">
                  <td className="whitespace-nowrap px-2 py-1.5 font-semibold">{e.first} {e.last}</td>
                  <td className="px-2 py-1.5">
                    <select aria-label={`Équipe de ${e.first} ${e.last}`} value={e.shift} onChange={(x) => setShift(e.id, x.target.value)} className="rounded-lg border border-slate-300 px-1 py-0.5">
                      {Object.entries(SHIFT_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </td>
                  {week.map((d) => {
                    const abs = absentOn(e.id, d)
                    const rest = e.restDays?.includes(dayDate(d).getDay())
                    const [s0, s1] = SHIFTS[e.shift]
                    return (
                      <td key={d} className="px-1 py-1.5 text-center">
                        {abs ? <span className="block rounded bg-amber-100 px-1 py-1 font-bold text-amber-800">{abs.type}</span> : rest ? <span className="block rounded bg-slate-100 px-1 py-1 text-slate-400">Repos</span> : <span className="block rounded bg-crf-sky px-1 py-1 font-semibold text-crf-blue">{s0}h–{s1 % 24}h</span>}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-500">Les absences approuvées et les jours de repos réduisent le personnel présent dans le magasin 3D (ex. nombre de caisses pouvant ouvrir).</p>
      </Card>
      <div className="grid gap-4 xl:grid-cols-2">
        <DataTable
          title="Absences & congés"
          icon="CalendarClock"
          name="absences"
          pageSize={8}
          actions={<Btn small icon="Plus" onClick={() => setDlg(true)}>Nouvelle demande</Btn>}
          filters={[{ key: 'status', label: 'Statut', options: ['En attente', 'Approuvé', 'Refusé'] }]}
          rows={absences}
          cols={[
            { key: (a) => empName(employees, a.empId), label: 'Salarié' },
            { key: 'type', label: 'Type' },
            { key: (a) => `${dayLabel(a.from)} → ${dayLabel(a.to)}`, label: 'Période' },
            { key: 'status', label: 'Statut', render: (v) => <Badge>{v}</Badge> },
            { label: 'Décision', render: (_, a) => a.status === 'En attente' && <div className="flex gap-1"><Btn small kind="green" onClick={() => setAbsence(a.id, 'Approuvé')}>Approuver</Btn><Btn small kind="ghost" onClick={() => setAbsence(a.id, 'Refusé')}>Refuser</Btn></div> },
          ]}
        />
        <DataTable
          title="Heures supplémentaires"
          icon="Timer"
          name="heures-sup"
          pageSize={8}
          actions={<Btn small kind="outline" icon="Plus" onClick={() => saveOvertime({ empId: list[0]?.id || employees[0].id, day: sim.day, hours: 1.5, reason: 'Réception camion' })}>Déclarer 1h30</Btn>}
          rows={overtime}
          cols={[
            { key: (o) => empName(employees, o.empId), label: 'Salarié' },
            { key: (o) => dayLabel(o.day), label: 'Jour' },
            { key: 'hours', label: 'Heures', align: 'right' },
            { key: 'reason', label: 'Motif' },
            { key: 'status', label: 'Statut', render: (v) => <Badge>{v}</Badge> },
            { label: 'Décision', render: (_, o) => o.status === 'En attente' && <div className="flex gap-1"><Btn small kind="green" onClick={() => setOvertime(o.id, 'Validé')}>Valider</Btn><Btn small kind="ghost" onClick={() => setOvertime(o.id, 'Refusé')}>Refuser</Btn></div> },
          ]}
        />
      </div>
      {dlg && <AbsenceForm onClose={() => setDlg(false)} />}
    </div>
  )
}

export function Performance() {
  useTick(3000)
  const employees = useBiz((s) => s.employees)
  const [role, setRole] = useState('')
  const list = employees.filter((e) => !role || e.role === role)
  const score = (e) => Math.round(e.kpi.customers * 0.6 + e.kpi.tasks * 1.5 + e.kpi.incidents * 4 + e.kpi.punctuality * 0.5 + e.rating * 10)
  const byRole = Object.entries(ROLES).map(([k, r]) => {
    const g = employees.filter((e) => e.role === k)
    return { label: r.label, value: g.length ? g.reduce((a, e) => a + score(e), 0) / g.length : 0 }
  }).sort((a, b) => b.value - a.value)
  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Score moyen par métier" icon="Gauge">
          <RankBars items={byRole} fmt={(v) => `${num(v)} pts`} tone="#0ca30c" />
        </Card>
        <Card title="Top 8 collaborateurs" icon="Star" className="xl:col-span-2">
          <RankBars items={[...employees].sort((a, b) => score(b) - score(a)).slice(0, 8).map((e) => ({ label: `${e.first} ${e.last} — ${roleLabel(e.role)}`, value: score(e) }))} fmt={(v) => `${num(v)} pts`} />
        </Card>
      </div>
      <DataTable
        title="Indicateurs individuels (mis à jour par la simulation)"
        icon="UserCheck"
        name="performance"
        actions={<Select value={role} onChange={setRole} options={[['', 'Tous les postes'], ...ROLE_OPTS]} className="w-auto" />}
        rows={list}
        cols={[
          { key: (e) => `${e.first} ${e.last}`, label: 'Salarié' },
          { key: (e) => roleLabel(e.role), label: 'Poste' },
          { key: (e) => e.kpi.customers, label: 'Clients servis', align: 'right' },
          { key: (e) => e.kpi.tasks, label: 'Tâches', align: 'right' },
          { key: (e) => e.kpi.incidents, label: 'Incidents traités', align: 'right' },
          { key: (e) => e.kpi.punctuality, label: 'Ponctualité', align: 'right', fmt: (v) => `${v} %` },
          { key: 'rating', label: 'Évaluation', align: 'right', fmt: (v) => `${v}/5` },
          { key: score, label: 'Score', align: 'right', render: (v) => <strong>{v}</strong> },
        ]}
      />
    </div>
  )
}

// ---------------- Incidents & interventions ----------------
function IncidentForm({ onClose }) {
  const open = useBiz((s) => s.openIncident)
  const [i, setI] = useState({ kind: 'technique', title: '', zone: 'Allée centrale', priority: 'Normale', x: 0, z: 0 })
  const ZONES = { 'Allée centrale': [0, -6], 'Caisses': [5, 12], 'Entrée principale': [5.5, 30], 'Rayon frais': [10, -24], 'Réserve / entrepôt': [-11, -44], 'Parking': [5, 45] }
  return (
    <Dialog title="Signaler un incident" onClose={onClose}>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
        e.preventDefault()
        const [x, z] = ZONES[i.zone]
        const inc = open({ ...i, x, z, source: 'signalement manuel' })
        if (useBiz.getState().settings.autoDispatch) dispatchIncident(inc.id)
        onClose()
      }}>
        <Field label="Intitulé" className="sm:col-span-2"><input required value={i.title} onChange={(e) => setI({ ...i, title: e.target.value })} className={inputCls} /></Field>
        <Field label="Type"><Select value={i.kind} onChange={(v) => setI({ ...i, kind: v })} options={[['technique', 'Technique'], ['propreté', 'Propreté'], ['sécurité', 'Sécurité'], ['client', 'Client']]} /></Field>
        <Field label="Priorité"><Select value={i.priority} onChange={(v) => setI({ ...i, priority: v })} options={['Basse', 'Normale', 'Haute']} /></Field>
        <Field label="Zone" className="sm:col-span-2"><Select value={i.zone} onChange={(v) => setI({ ...i, zone: v })} options={Object.keys(ZONES)} /></Field>
        <div className="flex justify-end gap-2 sm:col-span-2"><Btn kind="ghost" onClick={onClose}>Annuler</Btn><Btn type="submit" icon="Check">Créer</Btn></div>
      </form>
    </Dialog>
  )
}

export function Incidents() {
  useTick(1000)
  const incidents = useBiz((s) => s.incidents)
  const employees = useBiz((s) => s.employees)
  const [dlg, setDlg] = useState(false)
  const [sel, setSel] = useState(null)
  const cur = incidents.find((i) => i.id === sel)
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon="CircleAlert" tone="red" label="Ouverts" value={incidents.filter((i) => i.status === 'Ouvert').length} />
        <Stat icon="Wrench" tone="amber" label="Interventions en cours" value={incidents.filter((i) => i.status === 'En cours').length} />
        <Stat icon="CheckCircle2" tone="green" label="Résolus" value={incidents.filter((i) => i.status === 'Résolu').length} />
        <Stat icon="ShieldAlert" label="Priorité haute" value={incidents.filter((i) => i.priority === 'Haute' && i.status !== 'Résolu').length} />
      </div>
      <DataTable
        title="Incidents & interventions"
        icon="Wrench"
        name="incidents"
        actions={<Btn small icon="Plus" onClick={() => setDlg(true)}>Signaler</Btn>}
        filters={[{ key: 'status', label: 'Statut', options: ['Ouvert', 'En cours', 'Résolu'] }, { key: 'kind', label: 'Type', options: ['technique', 'propreté', 'sécurité', 'client'] }, { key: 'priority', label: 'Priorité', options: ['Basse', 'Normale', 'Haute'] }]}
        rows={incidents}
        empty="Aucun incident pour le moment — ils apparaissent automatiquement pendant les heures d’ouverture."
        cols={[
          { key: 'id', label: 'N°', render: (v) => <button type="button" className="font-mono text-xs font-bold text-crf-blue underline" onClick={() => setSel(v)}>{v}</button> },
          { key: 't', label: 'Heure' },
          { key: 'title', label: 'Incident' },
          { key: 'zone', label: 'Zone' },
          { key: 'kind', label: 'Type' },
          { key: 'priority', label: 'Priorité', render: (v) => <Badge>{v}</Badge> },
          { key: (i) => (i.assignee ? empName(employees, i.assignee) : '—'), label: 'Intervenant' },
          { key: 'status', label: 'Statut', render: (v) => <Badge>{v}</Badge> },
          { label: 'Actions', render: (_, i) => i.status !== 'Résolu' && <div className="flex gap-1">{i.status === 'Ouvert' && <Btn small icon="Navigation" onClick={() => dispatchIncident(i.id)}>Envoyer</Btn>}<Btn small kind="green" onClick={() => resolveIncident(i.id, i.assignee)}>Clore</Btn></div> },
        ]}
      />
      {cur && (
        <Dialog title={`${cur.id} — ${cur.title}`} onClose={() => setSel(null)}>
          <p className="text-sm text-slate-600">{cur.zone} · {cur.kind} · priorité {cur.priority}</p>
          <ol className="mt-3 space-y-2 border-l-2 border-crf-blue/30 pl-4">
            {cur.timeline.map((t, k) => <li key={k} className="text-sm"><span className="font-mono text-xs text-slate-500">{t.t}</span> — {t.text}</li>)}
          </ol>
        </Dialog>
      )}
      {dlg && <IncidentForm onClose={() => setDlg(false)} />}
    </div>
  )
}

export function SecurityAdmin() {
  return (
    <div className="space-y-4">
      <SecurityBoard />
      <Card title="Journal des événements magasin" icon="History"><Events /></Card>
    </div>
  )
}

export function Journal() {
  const audit = useBiz((s) => s.audit)
  return (
    <DataTable
      title="Journal d’audit (actions de gestion)"
      icon="History"
      name="journal"
      rowKey={(a) => a.t + a.action + a.detail + a.day}
      rows={audit}
      empty="Aucune action enregistrée"
      cols={[{ key: (a) => dayLabel(a.day), label: 'Jour' }, { key: 't', label: 'Heure' }, { key: 'action', label: 'Action' }, { key: 'detail', label: 'Détail' }]}
    />
  )
}
