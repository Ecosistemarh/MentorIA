// V0.4.3.1: panel de Nexo simplificado y con más espacio útil.
function fieldDisplay43_(value){return String(value==null?'':value).replace(/\bMentee\b/g,'Mente').replace(/\bmentee\b/g,'mente').replace(/\bMentees\b/g,'Mentes').replace(/\bmentees\b/g,'mentes').replace(/(^|[^\p{L}\p{N}_])mentís(?=$|[^\p{L}\p{N}_])/gu,'$1mentes').replace(/(^|[^\p{L}\p{N}_])Mentís(?=$|[^\p{L}\p{N}_])/gu,'$1Mentes').replace(/(^|[^\p{L}\p{N}_])mentí(?=$|[^\p{L}\p{N}_])/gu,'$1mente').replace(/(^|[^\p{L}\p{N}_])Mentí(?=$|[^\p{L}\p{N}_])/gu,'$1Mente').replace(/\baprendiz\b/g,'mente').replace(/\bAprendiz\b/g,'Mente').replace(/\bcolaborador\b/g,'mente').replace(/\bColaborador\b/g,'Mente');}
function roleDisplay43_(role){return role==='menti'?'Mente':role;}

const blank = () => ({ schema: 1, programs: [], people: [], mentors: [], log: [], config: { notifications: false, admins: [] }, revision: 0 });
const norm = x => String(x !== null && x !== void 0 ? x : '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ');
const zoneKey = x => ({ N: 'NORTE', S: 'SUR', 'ZONA NORTE': 'NORTE', 'ZONA SUR': 'SUR' }[norm(x)] || norm(x));
const programKey = p => [zoneKey(p.zone), norm(p.area), norm(p.position), norm(p.specialty)].join('|');
const matchProgram = (pg, p) => Boolean(pg.zone && pg.area && pg.position && p.zone && p.area && p.position && programKey(pg) === programKey(p));
const str = x => String(x !== null && x !== void 0 ? x : '').trim();
const email = x => str(x).toLowerCase();
const validEmail = x => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
const today = () => new Date(Date.now() - 6 * 3600000).toISOString().slice(0, 10);
const plus = (date, n) => new Date(Date.parse(date + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const uid = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
const roles = { menti: 'mentiEmail', teoria: 'theoryEmail', practica: 'practiceEmail' };
const roleNames = { menti: 'Mente', teoria: 'Mentor de teoría', practica: 'Mentor de práctica' };
const goodDate = x => /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(Date.parse(x)) && new Date(x + 'T12:00:00Z').toISOString().slice(0, 10) === x;
function requireThat(ok, msg) {
    if (!ok)
        throw Error(msg);
}
function eligible(p) { return p.employment !== 'B' && !p.end; }
function stateFor(s, u, admin) {
    if (admin)
        return s;
    return { schema: 1, revision: s.revision, programs: [], config: {}, log: [], people: s.people.filter(p => p.active && eligible(p) && Object.values(roles).some(k => email(p[k]) === u)).map(p => ({ id: p.id, payroll: p.payroll, name: p.name, position: p.position, area: p.area, location: p.location, start: p.start, active: p.active, tasks: p.tasks.filter(t => email(p[roles[t.role]]) === u).map(t => (Object.assign({}, t))), theory: p.theory, practice: p.practice })) };
}
function taskStatus(t, day = today()) { if (t.status === 'sin_registro')
    return 'Sin registro'; if (t.status === 'no_entregado')
    return 'No entregado'; if (t.legacy && t.status === 'pendiente')
    return 'Pendiente confirmado'; return t.status === 'realizada' ? 'Realizada' : t.status === 'no_aplica' ? 'No aplica' : t.due < day ? 'Vencida' : t.opens <= day ? 'En curso' : 'Programada'; }
function stats(people, day = today()) { const t = people.filter(p => p.active && eligible(p)).flatMap(p => p.tasks || []); const due = t.filter(x => x.due <= day && x.status !== 'no_aplica'); return { active: people.filter(p => p.active && eligible(p)).length, due: due.length, done: due.filter(x => x.status === 'realizada').length, late: t.filter(x => taskStatus(x, day) === 'Vencida').length }; }
function mentorRecord(d) {
    const m = {};
    for (const k of ['id', 'name', 'zone', 'area', 'position', 'phone', 'email', 'route', 'supervisors', 'payroll', 'role', 'notes', 'source'])
        m[k] = str(d[k]);
    requireThat(m.id && m.name, 'Identificador y nombre de mentor requeridos');
    m.active = d.active !== false;
    return m;
}
function mergeMentors(s, items) {
    var _a;
    requireThat(Array.isArray(items), 'Catálogo inválido');
    const incoming = items.map(mentorRecord);
    requireThat(new Set(incoming.map(m => m.id)).size === incoming.length, 'Identificadores repetidos');
    (_a = s.mentors) !== null && _a !== void 0 ? _a : (s.mentors = []);
    let count = 0;
    for (const m of incoming) {
        if (!s.mentors.some(x => x.id === m.id)) {
            s.mentors.push(m);
            count++;
        }
    }
    return count;
}
const LEGACY_SOURCE = 'Excel de Mentoring recibido 09/12/2026 · HOJA DE SEGUIMIENTO';
function legacyValue(p, k) { return p.historic && p.historic[k] ? p.historic[k].value : ''; }
function legacyFollowUp(p) { return p.followUp === true && eligible(p) && norm(p.legacyStatus) === 'EN PROCESO'; }
function legacyTasks(p) {
    const specs = [['AQ', 'Acuerdo de aprendizaje', 'confirmacion', 'teoria', 'V'], ['AR', 'Sesión de Mentoring 1', 'confirmacion', 'teoria', 'Y'], ['AS', 'Sesión de Mentoring 2', 'confirmacion', 'teoria', 'AA'], ['AT', 'Sesión final y checklist 3 — entrega registrada', 'confirmacion', 'teoria', 'AB']];
    ['AC', 'AD', 'AE', 'AF', 'AG', 'AH', 'AI', 'AJ'].forEach((k, i) => specs.push([k, 'Módulo ' + (i + 1) + ' — registro de evaluación', 'evaluacion', 'teoria', ['V', 'W', 'X', 'Y', 'Z', '', '', ''][i]]));
    specs.push(['AL', 'Examen final — registro de resultado', 'evaluacion', 'teoria', 'Z'], ['AM', 'Checklist 1 — resultado', 'checklist', 'practica', 'Y'], ['AN', 'Checklist 2 — resultado', 'checklist', 'practica', 'AA'], ['AO', 'Checklist 3 — resultado', 'checklist', 'practica', 'AB']);
    return specs.map(([col, name, kind, role, dateCol]) => { const raw = legacyValue(p, col), d = str(legacyValue(p, dateCol)), due = goodDate(d) ? d : '', statusText = norm(raw), score = kind !== 'confirmacion' && str(raw) !== '' && Number.isFinite(Number(raw)) && Number(raw) >= 0 && Number(raw) <= 100 ? String(raw) : ''; let status = 'sin_registro'; if (kind === 'confirmacion') {
        if (statusText === 'ENTREGADO')
            status = 'realizada';
        else if (statusText === 'NO ENTREGO')
            status = 'no_entregado';
    }
    else if (score !== '')
        status = 'realizada'; const note = status === 'realizada' ? 'Registro histórico; fecha real de entrega no disponible.' : status === 'no_entregado' ? 'El Excel indica NO ENTREGÓ.' : str(raw) !== '' ? 'Valor original no interpretable como resultado: ' + str(raw) : 'Sin resultado registrado; verificar aplicabilidad y evidencia.'; return { id: 'LEG-' + col, name, kind, role, week: 0, due, opens: '', status, score, note, actor: '', completed: '', attempts: [], legacy: true, source: LEGACY_SOURCE + '!' + col + p.sourceRow, referenceDate: true }; });
}
function mergeContinuity(s, d) {
    requireThat(d && d.schema === 1 && Array.isArray(d.people) && Array.isArray(d.programs) && Array.isArray(d.mentors), 'Archivo de migración no válido');
    requireThat(new Set(d.people.map(p => p.id)).size === d.people.length, 'IDs repetidos en archivo');
    let added = 0, prepared = 0, skipped = 0, updated = 0;
    const index = new Map(s.people.map(p => [p.id, p]));
    const cycles = new Set(s.people.map(p => str(p.payroll) + '|' + str(p.start)));
    for (const src of d.people) {
        requireThat(str(src.id) && str(src.payroll) && str(src.name), 'Expediente inválido');
        let p = index.get(src.id);
        if (p) {
            requireThat(str(p.payroll) === str(src.payroll) && norm(p.name) === norm(src.name) && p.start === src.start, 'Conflicto de identidad en expediente ' + src.id + '; no se escribe ningún cambio');
            p.historic = p.historic || {};
            for (const k of Object.keys(src.historic || {}))
                if (!Object.prototype.hasOwnProperty.call(p.historic, k))
                    p.historic[k] = src.historic[k];
            for (const k of ['legacyDepartment', 'legacyArea', 'legacyZone'])
                if (!p[k] && src[k])
                    p[k] = src[k];
            updated++;
        }
        else {
            const key = str(src.payroll) + '|' + str(src.start);
            if (cycles.has(key)) {
                skipped++;
                continue;
            }
            p = Object.assign(Object.assign({}, src), { active: false, tasks: [], historic: Object.assign({}, (src.historic || {})) });
            s.people.push(p);
            index.set(p.id, p);
            cycles.add(key);
            added++;
        }
        if (p.continuityImported)
            continue;
        if (p.legacyStatus === 'EN PROCESO' && p.employment === 'A' && !p.end && !p.active && !(p.tasks || []).length) {
            p.tasks = legacyTasks(p);
            p.followUp = true;
            p.continuityImported = true;
            prepared++;
        }
    }
    const mentors = mergeMentors(s, d.mentors);
    for (const pg of d.programs)
        if (!s.programs.some(x => x.id === pg.id))
            s.programs.push(pg);
    s.config.notifications = false;
    return { added, prepared, skipped, updated, mentors };
}
function manualTasks(p) { requireThat(goodDate(p.groupEntry), 'Confirma el ingreso al grupo con CUBO antes de iniciar seguimiento manual.'); const rows = [['AC', 'Acuerdo de aprendizaje', 'confirmacion', 'teoria', 7], ['SE1', 'Sesión de Mentoring 1', 'confirmacion', 'teoria', 30], ['CL1', 'Checklist 1 — resultado', 'checklist', 'practica', 30], ['SE2', 'Sesión de Mentoring 2', 'confirmacion', 'teoria', 60], ['CL2', 'Checklist 2 — resultado', 'checklist', 'practica', 60],  ['SE3', 'Sesión final', 'confirmacion', 'teoria', 90], ['CL3', 'Checklist 3 — resultado', 'checklist', 'practica', 90]]; return rows.map(([id, name, kind, role, day]) => ({ id: 'MAN-' + id, name, kind, role, week: Math.ceil(day / 7), due: plus(p.groupEntry, day), opens: '', status: 'sin_registro', score: '', note: 'Seguimiento manual; sin envío automático.', actor: '', completed: '', attempts: [], legacy: true, referenceDate: false, source: 'PEO-GRH-025' })); }
function mutate(s, action, data, u, admin) {
    var _a;
    const d = data || {};
    requireThat(admin || action === 'complete', 'Permiso insuficiente');
    let desc = '';
    if (action === 'import') {
        requireThat(!s.people.length && !s.programs.length, 'La importación inicial solo se permite en una base vacía.');
        requireThat(d.schema === 1 && Array.isArray(d.people) && Array.isArray(d.programs), 'Archivo de datos no válido');
        requireThat(new Set(d.people.map(p => p.id)).size === d.people.length, 'IDs repetidos');
        for (const p of d.people) {
            requireThat(str(p.id) && str(p.payroll) && str(p.name), 'Expediente inválido');
            p.active = false;
            p.tasks = [];
        }
        s.people = d.people;
        s.programs = d.programs;
        if (d.mentors)
            mergeMentors(s, d.mentors);
        desc = 'Importación inicial: ' + s.people.length + ' expedientes';
    }
    else if (action === 'mergeContinuity') {
        const r = mergeContinuity(s, d);
        desc = 'Migración 09/12: ' + r.added + ' altas, ' + r.prepared + ' seguimientos preparados, ' + r.updated + ' expedientes cotejados, ' + r.skipped + ' coincidencias de ciclo omitidas y ' + r.mentors + ' mentores nuevos';
    }
    else if (action === 'manualFollowUp') {
        const p = s.people.find(x => x.id === d.id);
        requireThat(p && eligible(p) && !p.active && !(p.tasks || []).length && norm(p.legacyStatus) !== 'COMPLETO', 'Expediente no disponible para seguimiento manual');
        p.tasks = manualTasks(p);
        p.followUp = true;
        p.continuityImported = true;
        p.legacyStatus = 'EN PROCESO';
        desc = 'Inicio de seguimiento manual ' + p.payroll;
    }
    else if (action === 'importMentors') {
        const n = mergeMentors(s, d.mentors);
        desc = 'Importación de catálogo: ' + n + ' mentores nuevos';
    }
    else if (action === 'mentor') {
        (_a = s.mentors) !== null && _a !== void 0 ? _a : (s.mentors = []);
        const previous = s.mentors.find(x => x.id === d.id);
        requireThat(!d.id || previous, 'Mentor inexistente');
        const m = mentorRecord(Object.assign(Object.assign({}, d), { id: (previous === null || previous === void 0 ? void 0 : previous.id) || uid(), source: (previous === null || previous === void 0 ? void 0 : previous.source) || 'Alta manual' }));
        if (previous)
            Object.assign(previous, m);
        else
            s.mentors.push(m);
        desc = (previous ? 'Edición' : 'Alta') + ' de mentor ' + m.id;
    }
    else if (action === 'person') {
        let p = s.people.find(x => x.id === d.id);
        const old = p ? Object.assign({}, p) : null;
        const keys = ['payroll', 'name', 'position', 'company', 'location', 'area', 'zone', 'start', 'end', 'employment', 'legacyStatus', 'theory', 'practice', 'mentiEmail', 'theoryEmail', 'practiceEmail', 'program', 'theoryId', 'practiceId', 'phone', 'cuboSource', 'cuboModified', 'groupEntry', 'specialty'];
        const v = {};
        for (const k of keys)
            v[k] = str(d[k]);
        requireThat(v.name && v.payroll && goodDate(v.start), 'Nombre, nómina y fecha de ingreso válidos son obligatorios.');
        requireThat(!v.end || goodDate(v.end), 'Fecha de baja inválida');
        for (const k of Object.values(roles)) {
            v[k] = email(v[k]);
            requireThat(!v[k] || validEmail(v[k]), 'Correo inválido: ' + v[k]);
        }
        requireThat(!v.program || s.programs.some(x => x.id === v.program && (matchProgram(x, v) || (old && old.program === v.program))), 'Programa no corresponde a zona, área y puesto');
        for (const [idKey, nameKey, emailKey] of [['theoryId', 'theory', 'theoryEmail'], ['practiceId', 'practice', 'practiceEmail']]) {
            if (v[idKey]) {
                const m = (s.mentors || []).find(x => x.id === v[idKey]);
                requireThat(m && (m.active || (old === null || old === void 0 ? void 0 : old[idKey]) === m.id), 'Mentor no disponible');
                v[nameKey] = m.name;
                v[emailKey] = validEmail(m.email) ? email(m.email) : '';
            }
        }
        if (!p) {
            requireThat(!s.people.some(x => x.payroll === v.payroll && x.start === v.start), 'Ya existe ese ciclo de nómina e ingreso.');
            p = { id: uid(), historic: {}, tasks: [], active: false };
            s.people.push(p);
        }
        else {
            requireThat(!s.people.some(x => x.id !== p.id && x.payroll === v.payroll && x.start === v.start), 'Ya existe ese ciclo de nómina e ingreso.');
            if (p.tasks.length && !p.followUp)
                requireThat(p.start === v.start && str(p.groupEntry) === v.groupEntry && str(p.specialty) === v.specialty && p.program === v.program, 'Con cronograma generado no se cambia fecha/programa; requiere revisión administrativa.');
        }
        if (p.followUp && p.tasks.length)
            requireThat(p.start === v.start && str(p.groupEntry) === v.groupEntry && p.payroll === v.payroll, 'Fecha y nómina del seguimiento ya generado no se cambian sin conciliación.');
        Object.assign(p, v);
        if (!eligible(p))
            p.active = false;
        desc = (old ? 'Actualización ' : 'Alta ') + p.payroll;
    }
    else if (action === 'activate') {
        const p = s.people.find(x => x.id === d.id);
        requireThat(p && eligible(p), 'Expediente no elegible');
        requireThat(!p.followUp && !(p.tasks || []).some(t => t.legacy), 'El seguimiento manual no se convierte automáticamente en cronograma institucional; requiere conciliación.');
        const pg = s.programs.find(x => x.id === p.program);
        requireThat(pg && pg.tasks.length && goodDate(p.start) && matchProgram(pg, p), 'Confirma programa exacto por zona, área y puesto y fecha válida');
        requireThat(p.theoryId && p.practiceId && [p.theoryId, p.practiceId].every(id => (s.mentors || []).some(m => m.id === id && m.active)), 'Asigna mentores activos de teoría y práctica');
        if (!p.tasks.length) {
            requireThat(pg.institutional && pg.confirmed, 'Programa histórico o borrador sin calendario validado. Configura un programa institucional antes de activar.');
            requireThat(goodDate(p.groupEntry), 'Se requiere fecha de ingreso al grupo confirmada en CUBO.');
            requireThat(p.start >= p.groupEntry, 'El inicio de Mentoring no puede preceder al ingreso.');
            p.tasks = buildInstitutionalTasks(pg, p.groupEntry, p.start);
        }
        p.active = true;
        desc = 'Activación ' + p.payroll;
    }
    else if (action === 'pause') {
        const p = s.people.find(x => x.id === d.id);
        requireThat(p, 'Expediente inexistente');
        p.active = false;
        desc = 'Pausa ' + p.payroll;
    }
    else if (action === 'program') {
        const p = s.programs.find(x => x.id === d.id);
        requireThat(!p || !p.institutional, 'Edita el programa desde su plantilla institucional');
        requireThat(str(d.name) && Array.isArray(d.tasks) && d.tasks.length, 'Programa sin nombre o actividades');
        const weeks = Number(d.weeks);
        requireThat(Number.isInteger(weeks) && weeks >= 1 && weeks <= 26, 'Duración inválida');
        const tasks = d.tasks.map(t => { requireThat(str(t.name) && Number.isInteger(+t.week) && +t.week >= 1 && +t.week <= weeks && roles[t.role] && ['confirmacion', 'evaluacion', 'checklist'].includes(t.kind), 'Actividad inválida'); return { id: str(t.id) || uid(), name: str(t.name), week: +t.week, role: t.role, kind: t.kind, source: str(t.source) }; });
        requireThat(new Set(tasks.map(t => t.id)).size === tasks.length, 'IDs de actividades duplicados');
        const zone = zoneKey(d.zone), area = str(d.area), position = str(d.position);
        requireThat(['NORTE', 'SUR'].includes(zone) && area && position, 'Zona, área y puesto obligatorios');
        requireThat(!s.programs.some(x => x.id !== d.id && matchProgram(x, { zone, area, position })), 'Ya existe un programa para esa zona, área y puesto');
        if (p)
            Object.assign(p, { name: str(d.name), zone, area, position, weeks, tasks });
        else
            s.programs.push({ id: uid(), name: str(d.name), zone, area, position, weeks, tasks });
        desc = 'Programa ' + d.name;
    }
    else if (action === 'institutionalProgram') {
        const template = MENTORI_CATALOG.programs.find(x => x.id === d.templateId);
        requireThat(template, 'Plantilla desconocida');
        const previous = s.programs.find(x => x.id === d.id);
        requireThat(!d.id || (previous && previous.institutional && previous.templateId === template.id), 'Programa institucional no válido');
        const zone = template.zone, area = str(d.area), position = str(d.position), specialty = template.specialty;
        requireThat(area && position, 'Indica área y puesto exactos del CUBO');
        const name = str(d.name) || template.position + ' · ' + zone + (specialty ? ' · ' + specialty : '');
        const tasks = institutionalTemplate(template);
        const days = d.days || {};
        tasks.forEach(t => { if (t.fixedDay !== null) {
            t.dueDay = t.fixedDay;
            return;
        } const n = days[t.id]; t.dueDay = (n === null || n === undefined || n === '') ? null : Number(n); requireThat(t.dueDay === null || (Number.isInteger(t.dueDay) && t.dueDay >= 0 && t.dueDay <= 90), 'Día de actividad inválido'); });
        const confirmed = d.confirmed === true;
        if (confirmed) {
            requireThat(tasks.every(t => t.dueDay !== null), 'Completa todos los días de los módulos antes de confirmar');
            const modules = tasks.filter(t => t.kind === 'evaluacion');
            const agreement = tasks.find(t => t.id === template.id + '-AC');
            agreement.dueDay = Math.min(7, modules[0].dueDay);
            requireThat(modules.every((t, i) => i === 0 || t.dueDay >= modules[i - 1].dueDay), 'Mantén el orden del índice temático.');
        }
        requireThat(!s.programs.some(x => x.id !== d.id && matchProgram(x, { zone, area, position, specialty })), 'Ya existe ese programa exacto; revisa el catálogo antes de duplicar');
        const rec = { id: previous ? previous.id : uid(), name, zone, area, position, specialty, weeks: 13, institutional: true, confirmed, templateId: template.id, tasks };
        if (previous)
            Object.assign(previous, rec);
        else
            s.programs.push(rec);
        desc = 'Programa institucional ' + name + ' · ' + (confirmed ? 'Calendario confirmado' : 'Borrador');
    }
    else if (action === 'complete') {
        const p = s.people.find(x => x.id === d.id), t = p === null || p === void 0 ? void 0 : p.tasks.find(x => x.id === d.task);
        requireThat(t && eligible(p) && (p.active || (admin && legacyFollowUp(p))), 'Actividad no disponible');
        requireThat(admin || email(p[roles[t.role]]) === u, 'Actividad no asignada');
        requireThat(['pendiente', 'realizada', 'no_aplica'].includes(d.status) || (admin && t.legacy && ['sin_registro', 'no_entregado'].includes(d.status)), 'Estatus inválido');
        requireThat(admin || d.status === 'realizada', 'Solo administración puede reabrir o marcar no aplica');
        requireThat(admin || t.opens <= today(), 'Actividad aún no habilitada');
        requireThat(admin || t.status === 'pendiente', 'Actividad ya cerrada');
        const score = str(d.score);
        if (score)
            requireThat(Number.isFinite(+score) && +score >= 0 && +score <= 100, 'Calificación debe ser de 0 a 100');
        if (d.status === 'realizada' && t.kind !== 'confirmacion')
            requireThat(score !== '', 'Registra el resultado de 0 a 100 del instrumento aplicado externamente');
        if (d.status === 'no_aplica')
            requireThat(str(d.note), 'Justifica no aplica');
        if (d.status === 'realizada' && t.kind !== 'confirmacion') {
            if (!Array.isArray(t.attempts))
                t.attempts = [];
            t.attempts.push({ score: Number(score), approved: Number(score) >= 90, actor: u, at: new Date().toISOString(), note: str(d.note).slice(0, 2000) });
        }
        Object.assign(t, { status: d.status, score: d.status === 'realizada' ? score : '', note: str(d.note).slice(0, 2000), actor: u, completed: ['realizada', 'no_aplica', 'no_entregado'].includes(d.status) ? new Date().toISOString() : '' });
        desc = 'Actividad ' + p.payroll + ' · ' + t.name + ' · ' + d.status;
    }
    else if (action === 'settings') {
        s.config.notifications = false;
        desc = 'Notificaciones ' + (s.config.notifications ? 'activadas' : 'desactivadas');
    }
    else
        throw Error('Acción desconocida');
    s.log.push({ at: new Date().toISOString(), actor: u, action, detail: desc });
    s.revision = (s.revision || 0) + 1;
    return s;
}
function reminders(s, day = today()) {
    var _a;
    const by = {};
    for (const p of s.people.filter(p => p.active && eligible(p)))
        for (const t of p.tasks.filter(t => t.status === 'pendiente' && t.opens <= day)) {
            const to = email(p[roles[t.role]]);
            if (!validEmail(to))
                continue;
            ((_a = by[to]) !== null && _a !== void 0 ? _a : (by[to] = [])).push({ name: p.name, position: p.position, task: t.name, week: t.week, due: t.due, role: roleNames[t.role] });
        }
    return by;
}
const MENTORI_CATALOG = {"programs":[{"id":"AS","zone":"SUR","area":"Almacén","position":"Restero","specialty":"","topics":["Inducción al área","Seguridad","SGI","Formatos y conociendo nuestros productos","Indicadores"],"received":[0,1,2,3,4],"source":"https://docs.google.com/document/d/1O5d3rs4kEZxL2T5oGcXOqg2wKdk3hcW2/edit","notes":"Final recibido; preguntas con imágenes por recuperar.","final":true},{"id":"AN","zone":"NORTE","area":"Almacén","position":"Restero","specialty":"","topics":["Inducción al área","SGI","Seguridad","Conociendo nuestros productos","Formatos","Armado de caja y descarga de producto","Indicadores"],"received":[0,1,2,3,4,5,6],"source":"https://docs.google.com/document/d/1DdN7C1YDfTq-5oIb905GWH3i0qvZWlKh/edit","notes":"Seis módulos e inducción. Sin examen final.","final":false},{"id":"CS","zone":"SUR","area":"CCETH","position":"Vendedor suplente B","specialty":"","topics":["Inducción al área","SGI","Seguridad","Actitud de servicio","Indicadores","Formatos","Conociendo nuestros productos"],"received":[0,2,3,4,5,6],"source":"https://docs.google.com/document/d/1EnrPm-QDBlzXvL-Bp3Oo5RkyGGrabCnt/edit","notes":"Programa común Norte y Sur. SGI por habilitar. Se conservan las versiones anteriores.","final":false},{"id":"CN","zone":"NORTE","area":"CCETH","position":"Vendedor suplente B","specialty":"","topics":["Inducción al área","SGI","Seguridad","Actitud de servicio","Indicadores","Formatos","Conociendo nuestros productos"],"received":[0,2,3,4,5,6],"source":"https://docs.google.com/document/d/1KAJAzPB2hynzQgtqxinXYIO5apH2OLtE/edit","notes":"Programa común Norte y Sur. SGI por habilitar. Se conservan las versiones anteriores.","final":false},{"id":"PG","zone":"SUR","area":"Producción","position":"Operario de producción","specialty":"Garrafón","topics":["Inducción al área","SGI","Seguridad y BHM","Inspección de Garrafón","Indicadores de Equipos de Mejora"],"received":[0,2,3,4],"source":"https://docs.google.com/document/d/1BSJ1Ko_6x_EOS0zH05UUFySrh7jqj0Q9/edit","notes":"Falta SGI; anotación «Eliminarla» pendiente. Final recibido.","final":true},{"id":"PR","zone":"SUR","area":"Producción","position":"Operario de producción","specialty":"Refresco","topics":["Inducción al área","SGI","Seguridad y BHM","Inspección de envase - Refresco","Indicadores de Equipos de Mejora"],"received":[0,2,3,4],"source":"https://docs.google.com/document/d/1mD9ptZMqAQu5FYxiWh75cojG21tpYkW8/edit","notes":"Encabezado Garrafón; asignación Refresco deducida del contenido. Falta SGI. Final recibido.","final":true},{"id":"SG","zone":"SUR","area":"Servicios Generales","position":"Auxiliar de servicios generales","specialty":"","topics":["Inducción al área","Seguridad","SGI","Formatos, reportes","Procedimientos","Norma Vehicular","Indicadores","Protocolo de Servicio","Actividades de servicios generales"],"received":[0,1,2,3,4,5,6,7,8],"source":"https://drive.google.com/drive/folders/1YCDWHasyDEu25WiK7eeQaWMyABmSSmnU","notes":"Ocho módulos e inducción. Sin examen final.","final":false},{"id":"VC","zone":"SUR","area":"Ventas Coca","position":"Ayudante suplente","specialty":"","topics":["Inducción al área","Seguridad","Protocolo de servicio","Conociendo nuestros productos e ICE","TPM","Embajadores","ISO"],"received":[0,1,2,3,4,5,6],"source":"","notes":"Ventas Coca Sur · preguntas de CC Sur. Revisar las claves y las anotaciones del original.","final":false},{"id":"RF","zone":"NORTE","area":"Refrigeración","position":"Auxiliar de refrigeración","specialty":"","topics":["Inducción al área","SGI","Norma Vehicular","Seguridad","Enfriadores","Procedimientos","TPM","Protocolo de Servicio","Indicadores"],"received":[0,1,2,3,4,5,6,7,8],"source":"https://drive.google.com/drive/folders/1CdAodd5A7dGz0rf2FyQ9wgSv-521_d8H","notes":"Ocho módulos con ponderación original. Inducción de respuesta abierta en revisión.","final":false},{"id":"VN","zone":"NORTE","area":"Ventas Coca","position":"Ayudante suplente","specialty":"","topics":["Inducción al área","SGI","Seguridad","Conociendo nuestros productos","Técnicas de carga","TPM","Protocolo de venta","Ejecución"],"received":[1,2,3,4,5,6,7],"source":"","notes":"Ventas Coca Norte · siete módulos. Inducción sin bloque independiente confirmado.","final":false}],"checklist":{"code":"FM-GRH-056","revision":"0","zone":"Por confirmar","position":"Vendedor suplente B","questions":["Cuenta con su EPP (Faja, botas y guantes)","Usa los estribos de la unidad, como puntos de apoyo.","Baja solo un garrafón a la vez del camión.","Evita dejar caer el peso del garrafón al bajarlo de la unidad. (Chicoteo)","Flexiona las piernas al realizar la carga.","La espalda se encuentra lo más erguida posible, al momento de levantar el garrafón.","Al ingresar al hogar no carga el garrafón en el hombro","Al llegar al domicilio escanea el código QR","Timbra o toca la puerta (No grita)","Saluda al cliente. “Buenos Días o Tardes” (En caso de conocer el nombre hacerlo por el nombre)","Además de la venta de garrafón, ofrece los demás productos del portafolio Coca Cola. (Proporciona cuponera, en caso de tenerla)","Pide permiso antes de ingresar al hogar.","Al ingresas al hogar, no fisgonea, ve directo a donde se te indica, dejar el garrafón y retírate.","Una vez proporcionado el servicio, sal del hogar y realiza el cobro correspondiente.","Antes de retirarte del hogar, agradece su preferencia y recuerda el día de su próxima visita.","Cuenta con licencia de conducir vigente.","Es amable y cortes con todos nuestros clientes","Cuida la imagen que da de la empresa","Es confiable y requiere mínima observación","Siempre está dispuesto a colaborar","Siempre es puntual y no falta"],"options":["Cumple","No cumple"],"revisions":["R1","R2","R3"],"status":"Por puesto · R1, R2 y R3"},"missing":["Cronograma vigente de módulos por puesto y zona.","SGI de CCETH, Garrafón y Refresco sin cuestionario propio.","Revisión de claves, ponderaciones y material gráfico antes de publicar."],"forms":["FM-GRH-048 — Acuerdo de aprendizaje","FM-GRH-047 — Sesión de Mentoring","Sesión Final"],"inventory":"https://docs.google.com/document/d/1jGRYcNPEP41gx77mk2dr0jIYOCT00Ufn1tzCouDR8wQ/edit","checklists":[{"code":"FM-GRH-056","revision":"0","zone":"Por confirmar","position":"Vendedor suplente B","questions":["Cuenta con su EPP (Faja, botas y guantes)","Usa los estribos de la unidad, como puntos de apoyo.","Baja solo un garrafón a la vez del camión.","Evita dejar caer el peso del garrafón al bajarlo de la unidad. (Chicoteo)","Flexiona las piernas al realizar la carga.","La espalda se encuentra lo más erguida posible, al momento de levantar el garrafón.","Al ingresar al hogar no carga el garrafón en el hombro","Al llegar al domicilio escanea el código QR","Timbra o toca la puerta (No grita)","Saluda al cliente. “Buenos Días o Tardes” (En caso de conocer el nombre hacerlo por el nombre)","Además de la venta de garrafón, ofrece los demás productos del portafolio Coca Cola. (Proporciona cuponera, en caso de tenerla)","Pide permiso antes de ingresar al hogar.","Al ingresas al hogar, no fisgonea, ve directo a donde se te indica, dejar el garrafón y retírate.","Una vez proporcionado el servicio, sal del hogar y realiza el cobro correspondiente.","Antes de retirarte del hogar, agradece su preferencia y recuerda el día de su próxima visita.","Cuenta con licencia de conducir vigente.","Es amable y cortes con todos nuestros clientes","Cuida la imagen que da de la empresa","Es confiable y requiere mínima observación","Siempre está dispuesto a colaborar","Siempre es puntual y no falta"],"options":["Cumple","No cumple"],"revisions":["R1","R2","R3"],"status":"Por puesto · R1, R2 y R3"},{"code":"FM-GRH-057","position":"Técnico en Refrigeración","questions":["Cuenta con su EPP (Faja, guantes, bota, camisa tipo polo y pantalón de mezclilla)","Sujeta con ambas manos uno de los extremos e inclinar el refrigerador hacia la parte de la rampa","Sube con cuidado a la rampa y maniobra el refrigerador con ambas manos, una de cada extremo, pasando de la rampa hacia la caja hasta acomodarlo junto a la redila.","Sujeta con un cincho el refrigerador hasta dejarlo totalmente seguro","Con ambas manos se sostiene la rampa y se levanta para asegurarla con los seguros que tiene incluidos","Realiza los ejercicios de calistenia antes de iniciar las labores del día","Realiza la secuencia de ruta","Realiza el protocolo de servicio"],"revision":"0","status":"Por puesto · R1, R2 y R3"},{"code":"FM-GRH-058","position":"Auxiliar de Servicios Generales","questions":["Cuenta con su EPP de acuerdo a la actividad que va a desarrollar. Trabajos en altura (casco, chaleco, botas, pantalón de mezclilla, camisa tipo polo) Jardinería (chaleco, botas, pantalón de mezclilla, camisa tipo polo, auriculares) Soldador (guantes, botas, careta, pantalón de mezclilla, camisa tipo polo) Limpieza (chaleco, botas, pantalón de mezclilla, camisa tipo polo) Reparación de tarimas (lentes, botas, pantalón de mezclilla, camisa tipo polo, auriculares)","Visualiza el peso del material a cargar.","Sujeta firmemente con ambas manos los extremos del material.","Se pone de acuerdo con su compañero para poder levantarlo al mismo tiempo.","Flexiona las piernas en el momento en que levanta la carga.","Posiciona la carga de manera horizontal.","Lleva la carga al lugar en donde se colocará, procurando mantenerla lo más cercana a él.","Coloca cuidadosamente la carga en el espacio asignado.","Verifica que haya quedado correctamente para evitar accidentes.","Realiza los ejercicios de calistenia antes de iniciar las labores del día.","Realiza el protocolo de servicio."],"revision":"0","status":"Por puesto · R1, R2 y R3"},{"code":"FM-GRH-059","position":"Restero","questions":["Cuenta con su EPP (Faja, botas), guantes y lentes (cuando se trabaja con vidrio).","Flexiona las piernas al realizar la carga.","Procura mantener tu espalda lo más erguida posible.","Toma firmemente la carga con las dos manos.","Levanta la carga utilizando las piernas y no los músculos de la espalda.","Procura en el trayecto mantener la carga lo más cercano al cuerpo.","Lee cuidadosamente el pedido (etiqueta) a armar.","Acomoda las cajas con mayor número solicitado, tomado en cuenta el volumen y peso de estas.","El producto envasado en vidrio debe de acomodarse por seguridad, en la base de la carga o lo más cercana a esta.","Coloca cartón entre cada cama, esto dará firmeza a la carga.","Acomoda de forma apilada el producto repetido.","Evita colocar producto de forma escalonada, una sola presentación en un nivel y en seguida otro.","El botelleo debe acomodarse dentro de la carga en la parte superior y en caso de ser necesario colocarlo en rejas de plástico.","Al terminar emplaya la carga en caso de ser necesario."],"revision":"0","status":"Por puesto · R1, R2 y R3"},{"code":"FM-GRH-060","position":"Operario de Producción Garrafón","questions":["Cuenta con su EPP e inocuidad (Faja, tapones auditivos y zapatos de seguridad, cofia y cubre bocas cuando ingresan a áreas sensibles.","Evita girar la cintura de más.","Procura portar su faja durante la operación de entarimado","Usa el cubre boca cubriendo totalmente nariz y boca","Realiza correctamente el procedimiento de lavado de manos","Sigue los hábitos personales a considerar en la práctica de los BHM´s (Cabello corto en hombres o recogido en mujeres, uñas cortas, uniformes limpios, manos limpias, cuidado de heridas y evitar uso de alhajas).","La distancia de los ojos al garrafón es de 50 a 60 cm"],"revision":"0","status":"Por puesto · R1, R2 y R3"},{"code":"FM-GRH-061","position":"Operario de Producción Refresco","questions":["Cuenta con su EPP (Faja, botas y tapones auditivos), (guantes anticorte, mangas anticorte y lentes, cuando se trabaja con vidrio)","Flexiona las piernas al realizar la carga.","Procura mantener su espalda lo más erguida posible.","Toma firmemente la carga con las dos manos.","Levanta la carga utilizando las piernas y no los músculos de la espalda.","Hace el levantamiento y retiro de tarimas entre dos personas","Usa el cubre boca cubriendo totalmente nariz y boca","Realiza correctamente el procedimiento de lavado de manos","Sigue los hábitos personales a considerar en la práctica de los BHM´s (Cabello corto en hombres o recogido en mujeres, uñas cortas, uniformes limpios, manos limpias, cuidado de heridas y evitar uso de alhajas y de celular).","Retiro correcto de envase que no cumple con los requisitos de la compañía","Separación correcta de envase en lámparas de inspección","La distancia de los ojos a la botella es de 50 a 60 cm"],"revision":"0","status":"Por puesto · R1, R2 y R3"},{"code":"FM-GRH-062","position":"Ayudante Suplente","questions":["Cuenta con su EPP (Faja, botas, guantes, lentes, mangas y gorra)","Flexiona las piernas al realizar la carga.","Procura mantener tu espalda lo más erguida posible.","Toma firmemente la carga con las dos manos.","Levanta la carga utilizando las piernas y no los músculos de la espalda.","Procura en el trayecto mantener la carga lo más cercano a al cuerpo.","El interior de la cabina se encuentre limpio.","Asiste en maniobra de reversa"],"revision":"0","status":"Por puesto · R1, R2 y R3"}]};
function institutionalTemplate(c) {
    const fixed = (id, name, kind, role, day, source) => ({ id: c.id + '-' + id, name, kind, role, fixedDay: day, dueDay: day, source, week: Math.max(1, Math.ceil(day / 7)) });
    const rows = [fixed('AC', 'Acuerdo de aprendizaje', 'confirmacion', 'teoria', 7, 'FM-GRH-048 / PEO-GRH-025')];
    c.topics.forEach((name, i) => rows.push({ id: c.id + '-M' + i, name: (i ? 'Módulo ' + i + ' — ' : '') + name, kind: 'evaluacion', role: 'teoria', fixedDay: null, dueDay: null, week: 1, source: 'Índice temático; ' + (c.received.includes(i) ? 'material localizado; clave pendiente' : 'instrumento o correspondencia pendiente') }));
    if (c.final)
        rows.push({ id: c.id + '-FINAL', name: 'Examen final', kind: 'evaluacion', role: 'teoria', fixedDay: null, dueDay: null, week: 1, source: 'Examen localizado; clave y fecha pendientes' });
    [30, 60, 90].forEach((day, i) => { rows.push(fixed('CL' + i, 'Checklist de desempeño — R' + (i + 1), 'checklist', 'practica', day, 'PEO-GRH-025, actividad 5')); rows.push(fixed('SE' + i, day === 90 ? 'Sesión de Mentoring — cierre' : 'Sesión de Mentoring — ' + (i + 1), 'confirmacion', 'teoria', day, 'PEO-GRH-025, actividad 7')); });

    return rows;
}
function buildInstitutionalTasks(pg, entry, start) {
    requireThat(pg.confirmed && pg.tasks.every(t => Number.isInteger(t.dueDay) && t.dueDay >= 0 && t.dueDay <= 90), 'Calendario incompleto');
    return pg.tasks.filter(t=>!dominio75_(t)).map(t=> { const due = plus(entry, t.dueDay), open = plus(entry, Math.max(0, t.dueDay - 7)); return Object.assign(Object.assign({}, t), { week: Math.max(1, Math.ceil(t.dueDay / 7)), opens: open < start ? start : open, due, status: 'pendiente', score: '', note: '', actor: '', completed: '', attempts: [] }); });
}
const $ = id => document.getElementById(id), esc = x => str(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), e = esc;
const server = true;
let S = blank(), admin = true, user = 'Administrador local', page = 'Inicio', search = '', filter = 'all', areaFilter = '', currentId = '', busy = false;
function notice(msg, error = false) { $('notice').className = error ? 'error' : 'ok'; $('notice').textContent = msg; window.scrollTo({ top: 0, behavior: 'smooth' }); }
function rpc272(method,args) { return new Promise((resolve,reject)=>{let finished=false;const timer=setTimeout(()=>{if(!finished){finished=true;reject(Error('Tiempo de espera agotado en '+method+'. Recarga antes de repetir un guardado.'));}},90000);function done(cb,v){if(finished)return;finished=true;clearTimeout(timer);cb(v);}try{const runner=google.script.run.withSuccessHandler(r=>done(resolve,r)).withFailureHandler(err=>{const msg=(err&&err.message)||String(err||'No hubo respuesta de Apps Script');if(msg.includes('MENTORI_AUTH_REQUIRED:'))adminReset42('El enlace fue sustituido o no es válido. Solicita el enlace vigente.');done(reject,Error(msg));});if(method==='apiTransport272')runner.apiTransport272(args[0],args[1],args[2],args[3],adminToken42);else runner.apiBlocks272(args[0],args[1],adminToken42);}catch(err){done(reject,err);}}); }
function envelope272(raw,operation){const prefix='MTR272:';if(typeof raw!=='string'||raw.indexOf(prefix)!==0)throw Error('Respuesta de transporte inválida ('+operation+'). Verifica que Code.gs y la implementación correspondan a V0.2.8.');try{return JSON.parse(raw.slice(prefix.length));}catch(err){throw Error('Respuesta incompleta ('+operation+'). Recarga Mentoring antes de repetir un guardado.');}}
async function apiCall(action,data){const env=envelope272(await rpc272('apiTransport272',[action,data||{},S.revision,typeof DecompressionStream==='function']),action);if(env.type==='json'){if(typeof env.value!=='string')throw Error('Respuesta JSON inválida en '+action);return JSON.parse(env.value);}if(env.type==='gzip')return decode30(env.value,'gzip',env.chars);if(env.type!=='blocks'||!(/^[a-f0-9]{64}$/i.test(env.ticket))||!Number.isInteger(env.count)||env.count<1||env.count>140)throw Error('Metadatos de respuesta inválidos en '+action);const blocks=new Array(env.count);const starts=[];for(let i=0;i<env.count;i+=3)starts.push(i);for(let j=0;j<starts.length;j+=3){await Promise.all(starts.slice(j,j+3).map(async start=>{const part=envelope272(await rpc272('apiBlocks272',[env.ticket,start]),'bloque '+start);if(part.type!=='part'||part.start!==start||!Array.isArray(part.blocks)||part.blocks.length!==Math.min(3,env.count-start)||!part.blocks.every(x=>typeof x==='string'))throw Error('La respuesta está incompleta en el bloque '+start+'. Recarga Mentoring antes de repetir un guardado.');part.blocks.forEach((x,k)=>{blocks[start+k]=x;});}));}const b64=blocks.join('');if(b64.length!==env.length)throw Error('No coincide la longitud de la respuesta. Recarga Mentoring.');return decode30(b64,env.encoding||'utf8',env.chars);}

async function init() { try {
    if (server) {
        const r = await apiCall('get');
        S = r.state;
        user = r.user;
        admin = r.admin;
        page = admin ? 'Inicio' : 'Mis actividades';
    }
    else {
        const raw = localStorage.getItem('mentori.v02');
        if (raw)
            S = JSON.parse(raw);
    }
    $('identity').textContent = server ? user : 'Vista local · sin correo automático';
    render();
}
catch (err) {
    notice(err.message, true);
} }
async function act(action, data) { if (busy)
    return false; busy = true; try {
    if (server) {
        const r = await apiCall(action, data);
        S = r.state;
        admin = r.admin;markLive30();
    }
    else {
        const copy = JSON.parse(JSON.stringify(S));
        mutate(copy, action, data, user, true);
        localStorage.setItem('mentori.v02', JSON.stringify(copy));
        S = copy;
    }
    render();
    notice('Cambios guardados.');
    return true;
}
catch (err) {
    notice(err.message || String(err), true);
    alert(err.message || String(err));
    return false;
}
finally {
    busy = false;
} }
function navigate(p) { page = p; search = ''; filter = 'all'; areaFilter = ''; render(); }
function render() { const pages = admin ? ['Dashboard', 'Colaboradores', 'Mentores', 'Programas', 'Instrumentos', 'Administración'] : ['Mis actividades']; $('nav').innerHTML = pages.map(p => `<button class="${page === p ? 'sel' : ''}" data-page="${e(p)}">${e(p==='Seguimiento'?'Seguimiento de mentes':p==='Comunicaciones'?'Comunicaciones mentor':p==='Colaboradores'?'Mentes':p)}</button>`).join(''); $('nav').querySelectorAll('button').forEach(b => b.onclick = () => navigate(b.dataset.page)); if (!admin) {
    myTasks();
    return;
} ({ Dashboard: dashboard, Colaboradores: people, Mentores: mentors, Programas: programs, Instrumentos: instruments, 'Administración': settings }[page] || dashboard)(); }
function layout(title, sub, body) { $('app').innerHTML = `<h1>${title}</h1><p class="muted">${sub}</p>${body}`; }
function metric(name, val, sub = '') { return `<div class="card"><div class="muted">${name}</div><div class="metric">${val}</div><div class="sub">${sub}</div></div>`; }
function pct(n, d) { return d ? Math.round(100 * n / d) + '%' : '—'; }
function progress(n, d) { return `<div>${pct(n, d)}</div><div class="progress"><span style="width:${d ? 100 * n / d : 0}%"></span></div>`; }
function dashboard() { var _b; const q = stats(S.people), follow = S.people.filter(legacyFollowUp), unmapped = S.people.filter(p => !p.program).length, groups = {}; for (const p of S.people) {
    const a = p.area || 'Área pendiente de asignar';
    ((_b = groups[a]) !== null && _b !== void 0 ? _b : (groups[a] = [])).push(p);
} layout('Panel de seguimiento', 'Control de cumplimiento de actividades exigibles de ciclos activados. Los resultados históricos se mantienen separados.', `<div class="grid">${metric('Expedientes', S.people.length, 'Importados y registrados')}${metric('Seguimiento manual', follow.length, 'En proceso según registro · validar con CUBO')}${metric('Entregas históricas', follow.flatMap(p => p.tasks).filter(t => t.legacy && t.kind === 'confirmacion' && t.status === 'realizada' && t.id.startsWith('LEG-')).length, 'Sin repetir captura')}${metric('Ciclos activos', q.active)}${metric('Cumplimiento al día', pct(q.done, q.due), `${q.done} de ${q.due} exigibles`)}${metric('Actividades vencidas', q.late)}${metric('Sin programa', unmapped, 'Requieren revisión')}</div><div class="card"><h2>Seguimiento por área</h2><div class="scroll"><table><thead><tr><th>Área</th><th>Expedientes</th><th>Activos</th><th>Cumplimiento</th><th>Vencidas</th></tr></thead><tbody>${Object.entries(groups).map(([a, p]) => { const x = stats(p); return `<tr><td>${e(a)}</td><td>${p.length}</td><td>${x.active}</td><td>${progress(x.done, x.due)}</td><td>${x.late}</td></tr>`; }).join('')}</tbody></table></div></div><div class="card"><h2>Histórico importado</h2><div class="grid">${['COMPLETO', 'EN PROCESO', 'NO', ''].map(x => metric(x || 'Sin estatus', S.people.filter(p => p.legacyStatus === x).length)).join('')}</div><p class="sub">No se deduce cumplimiento nuevo a partir de un estatus histórico. Abre cada expediente para consultar sus evidencias originales.</p></div>${!S.people.length ? '<button class="primary" onclick="navigate(\'Administración\')">Importar datos iniciales</button>' : ''}`); }
function people() { layout('Mentes', 'Inscripciones, asignación de programa y mentores, historial y cronograma.', `<div class="toolbar"><input id="search" placeholder="Nombre, nómina o puesto" value="${e(search)}"><select id="filter"><option value="all">Todos los expedientes</option><option value="followup">Seguimiento manual</option><option value="active">Ciclos activos</option><option value="unmapped">Sin programa</option><option value="eligible">Sin baja registrada</option><option value="history">Con baja registrada</option></select><select id="areaFilter"><option value="">Todas las áreas</option>${[...new Set(S.people.map(p => p.area).filter(Boolean))].sort().map(a => `<option>${e(a)}</option>`).join('')}</select><button class="primary" onclick="lookupPerson()">+ Inscribir desde CUBO</button></div><div class="card scroll" id="peopleTable"></div>`); $('filter').value = filter; $('areaFilter').value = areaFilter; $('search').oninput = () => { search = $('search').value; peopleTable(); }; $('filter').onchange = () => { filter = $('filter').value; peopleTable(); }; $('areaFilter').onchange = () => { areaFilter = $('areaFilter').value; peopleTable(); }; peopleTable(); }
function peopleTable() { const q = search.toLowerCase(), list = S.people.filter(p => (!q || [p.name, p.payroll, p.position].some(x => str(x).toLowerCase().includes(q))) && (!areaFilter || p.area === areaFilter) && (filter === 'all' || filter === 'followup' && legacyFollowUp(p) || filter === 'active' && p.active || filter === 'unmapped' && !p.program || filter === 'eligible' && eligible(p) || filter === 'history' && !eligible(p))); $('peopleTable').innerHTML = `<p class="sub">${list.length} expedientes · mostrando hasta 150; utiliza los filtros.</p><table><thead><tr><th>Nómina / mente</th><th>Puesto</th><th>Programa</th><th>Mentor teoría</th><th>Estado histórico / ciclo</th><th>Avance exigible</th><th></th></tr></thead><tbody>${list.slice(0, 150).map(p => { var _b; const v = stats([p]); return `<tr><td><b>${e(p.name)}</b><div class="sub">Nómina: ${e(p.payroll||'Sin registro')} · ${e(p.location)}${p.legacyZone ? ' · Zona histórica ' + e(p.legacyZone) : ''}</div></td><td>${e(p.position || 'Sin puesto')}</td><td>${e(((_b = S.programs.find(x => x.id === p.program)) === null || _b === void 0 ? void 0 : _b.name) || 'Por asignar')}</td><td>${e(p.theory || '—')}</td><td>${e(p.legacyStatus || 'Sin estatus')}<div class="sub">${!eligible(p) ? 'Baja' : p.active ? 'Activo' : legacyFollowUp(p) ? 'Seguimiento manual' : 'Sin activar'}</div></td><td>${progress(v.done, v.due)}</td><td><button data-person="${e(p.id)}">Abrir</button></td></tr>`; }).join('')}</tbody></table>`; $('peopleTable').querySelectorAll('[data-person]').forEach(b => b.onclick = () => openPerson(b.dataset.person)); }
function closeFollow271(){const d=$('dlg');if(d.open)d.close();const target=$('followTable26');if(target)target.scrollIntoView({block:'start'});}
function dialog(title, body) {
    const d = $('dlg'), inline = page === 'Seguimiento' && admin;
    if(d.open && d.classList.contains('inline271')!==inline) d.close();
    d.classList.toggle('inline271',inline);
    d.innerHTML = `<div class="split"><h2 tabindex="-1">${e(title)}</h2><button type="button" onclick="${inline?'closeFollow271()':"document.getElementById('dlg').close()"}">Cerrar</button></div>${body}${inline?'<div class="toolbar"><button type="button" onclick="closeFollow271()">Cerrar y volver al cronograma</button></div>':''}`;
    if(!d.open){if(inline)d.show();else d.showModal();}
    if(inline){requestAnimationFrame(()=>{if(!d.open||!d.classList.contains('inline271'))return;const heading=d.querySelector('h2');if(heading)heading.focus({preventScroll:true});d.scrollIntoView({block:'start'});});}
}
const field = (key, label, value, type = 'text') => `<label>${label}<input name="${key}" type="${type}" value="${e(value)}"></label>`;
// V0.5.5 — clasificación editable y comparación directa con el Google Sheet maestro.
const CUBO_FIELDS55=['zone','area','position','specialty','location'];
const CUBO_LABEL55={zone:'Zona',area:'Área',position:'Puesto',specialty:'Especialidad',location:'Ubicación'};
function zoneField55_(value){const z=zoneKey(value);return `<label>Zona<select name="zone"><option value="" ${!z?'selected':''}>Por confirmar</option>${['NORTE','SUR'].map(v=>`<option value="${v}" ${z===v?'selected':''}>${v==='NORTE'?'Norte':'Sur'}</option>`).join('')}${z&&!['NORTE','SUR'].includes(z)?`<option value="${e(z)}" selected>${e(value)} (por revisar)</option>`:''}</select></label>`;}
function profileSame55(k,a,b){return norm(k==='zone'?zoneKey(a):a)===norm(k==='zone'?zoneKey(b):b);}
function bindCuboProfile55_(f,p,id,seed){
 const el=$('cuboProfile55');if(!el)return;
 if(!server){el.textContent='La consulta al CUBO requiere Apps Script.';return;}
 const meta=id&&S.config&&S.config['cuboPerfil55:'+id]||{},manual=meta.manual||{};
 let cp=null,loading=false;
 const valid=k=>cp&&(k==='zone'?['NORTE','SUR'].includes(zoneKey(cp.zone)):k==='specialty'?!!cp.profileConfirmed||!!str(cp.specialty):!!str(cp[k]));
 const historical=()=>cp&&id&&(cp.employment!=='A'||cp.end||norm(cp.name)!==norm(p.name)||!goodDate(p.start)||p.start<cp.groupEntry||p.groupEntry&&p.groupEntry!==cp.groupEntry||p.end||p.employment==='B');
 function adjustProgram(){if(id)return;const v=Object.fromEntries(new FormData(f));const chosen=S.programs.find(pg=>pg.id===v.program);if(chosen&&matchProgram(chosen,v))return;const matches=S.programs.filter(pg=>pg.institutional&&pg.confirmed&&matchProgram(pg,v));f.elements.program.value=matches.length===1?matches[0].id:'';}
 function draw(r){if(!f.isConnected)return;
  const rows=CUBO_FIELDS55.map(k=>{const a=f.elements[k].value;const different=!profileSame55(k,a,cp[k]);const retained=Object.prototype.hasOwnProperty.call(manual,k)&&!(f.cuboReset55||[]).includes(k);return `<tr><td>${CUBO_LABEL55[k]}</td><td>${e(valid(k)?cp[k]||'No aplica':'Por confirmar')}</td><td>${e(a||'—')}${retained?' <small class="sub">Manual</small>':different?' <small class="sub">Distinto</small>':''}</td></tr>`;}).join('');
  const history=historical();el.innerHTML=`<div class="split"><b>CUBO ECO · Google Sheets</b><button type="button" id="cuboReload55">Consultar de nuevo</button></div><p class="sub">Corte: ${e(r.cutoff||'No informado')} · Última revisión: ${e(r.lastReview||r.modified||'—')}</p>${history?'<p class="warn">Este expediente no corresponde al ciclo activo del CUBO. No se aplicarán cambios de clasificación hasta conciliar el ciclo.</p>':''}<div style="overflow-x:auto"><table><thead><tr><th>Campo</th><th>CUBO vigente</th><th>Mentori</th></tr></thead><tbody>${rows}</tbody></table></div>${!cp.profileConfirmed?'<p class="sub">El CUBO no trae zona explícita ni una equivalencia verificada para este perfil. Selecciona Norte o Sur manualmente.</p>':''}<div class="toolbar"><button type="button" id="cuboApply55" ${history?'disabled':''}>Actualizar desde CUBO</button><button type="button" id="cuboReset55" ${history?'disabled':''}>Restablecer datos del CUBO</button></div><p class="sub">Actualizar conserva las correcciones manuales ya guardadas. Restablecer elimina las correcciones de los campos que CUBO confirma; la zona sin confirmar se conserva. Guarda el expediente para aplicar los cambios.</p>${id&&(p.tasks||[]).length?'<p class="sub">Se conserva el programa y las evaluaciones de este ciclo. Si cambia el puesto real, concilia el programa por separado.</p>':''}`;
  $('cuboReload55').onclick=load;$('cuboApply55').onclick=()=>apply(false,r);$('cuboReset55').onclick=()=>apply(true,r);
 }
 function apply(all,r){if(historical())return;const keys=CUBO_FIELDS55.filter(k=>valid(k)&&(all||!Object.prototype.hasOwnProperty.call(manual,k)));f.cuboReset55=keys;f.cuboTouched55=(f.cuboTouched55||[]).filter(x=>!keys.includes(x));f.cuboRefresh55=true;for(const k of keys)f.elements[k].value=k==='zone'?zoneKey(cp[k]):str(cp[k]);adjustProgram();draw(r);}
 function show(r){if(!f.isConnected)return;if(!r||!r.person){el.innerHTML='<p class="warn">Nómina no localizada en el CUBO vigente. No se puede actualizar su clasificación.</p><button type="button" id="cuboReload55">Reintentar</button>';$('cuboReload55').onclick=load;return;}cp=r.person;f.cuboResponse55=r;draw(r);}
 async function load(){if(loading)return;loading=true;el.textContent='Consultando Google Sheet CUBO ECO…';try{const r=await apiCall('cuboLookup',{payroll:p.payroll});show(r);}catch(err){if(!f.isConnected)return;el.innerHTML=`<p class="warn">${e(err.message||'No se pudo consultar el CUBO.')}</p><button type="button" id="cuboReload55">Reintentar</button>`;$('cuboReload55').onclick=load;}finally{loading=false;}}
 for(const k of CUBO_FIELDS55){f.elements[k].addEventListener('change',()=>{f.cuboReset55=(f.cuboReset55||[]).filter(x=>x!==k);f.cuboTouched55=[...new Set([...(f.cuboTouched55||[]),k])];adjustProgram();if(cp&&f.cuboResponse55)draw(f.cuboResponse55);});}
 if(seed&&seed.cuboLookup55)show(seed.cuboLookup55);else if(p.payroll)load();else el.textContent='Inscríbete desde una consulta por nómina del CUBO.';
}
function editPerson(id, seed) { const p = S.people.find(x => x.id === id) || seed || { start: today(), employment: 'A' }; dialog(id ? 'Editar expediente' : 'Nueva inscripción', `<form id="personForm"><div id="cuboProfile55" class="card" style="margin:0 0 12px;padding:12px"></div><div class="fields">${[['payroll', 'Nómina'], ['name', 'Nombre'], ['position', 'Puesto'], ['company', 'Empresa'], ['location', 'Bodega / ubicación'], ['area', 'Área'], ['zone', 'Zona'], ['specialty', 'Especialidad operativa (si aplica)'], ['start', 'Inicio de Mentoring', 'date'], ['end', 'Fecha de baja', 'date'], ['employment', 'Estatus laboral (A/B)'], ['legacyStatus', 'Estatus histórico'], ['phone', 'Teléfono del mente'], ['mentiEmail', 'Correo del mente', 'email']].map(([k, l, t]) => k==='zone'?zoneField55_(p.zone):field(k, l, p[k], t)).join('')}${mentorSelect('theoryId', 'Mentor de teoría', p.theoryId, p.theory)}${mentorSelect('practiceId', 'Mentor de práctica', p.practiceId, p.practice)}<label>Programa<select name="program"><option value="">Por asignar</option>${S.programs.map(x => `<option value="${e(x.id)}" ${p.program === x.id ? 'selected' : ''}>${e(x.name)} · ${e(x.zone || 'Zona pendiente')} · ${e(x.area || 'Área pendiente')}${x.specialty ? ' · ' + e(x.specialty) : ''}${x.institutional ? (x.confirmed ? ' · Validado' : ' · Borrador') : ' · Histórico'}</option>`).join('')}</select></label></div><p class="sub">Ingreso al grupo: ${e(p.groupEntry || 'Pendiente de confirmar con CUBO')}. El programa no se activa hasta confirmar el cronograma. La asignación de responsables de la matriz es provisional.</p><button class="primary" type="submit">Guardar expediente</button></form>`); $('personForm').onsubmit = async (ev) => { ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.target)); d.id = id || ''; d.theory = p.theory || ''; d.practice = p.practice || ''; d.theoryEmail = p.theoryEmail || ''; d.practiceEmail = p.practiceEmail || ''; d.cuboSource = p.cuboSource || ''; d.cuboModified = p.cuboModified || ''; d.groupEntry = p.groupEntry || ''; const f=ev.target;d.cuboReset55=f.cuboReset55||[];d.cuboRefresh55=!!f.cuboRefresh55;if(!id)d.cuboTouched55=f.cuboTouched55||[]; if (await act('person', d))
    $('dlg').close(); }; bindCuboProfile55_($('personForm'),p,id,seed); }
function taskCards(p) { return (p.tasks || []).slice().sort((a, b) => a.legacy && b.legacy ? 0 : a.week - b.week || str(a.due).localeCompare(str(b.due))).map(t => `<div class="activity"><div class="split"><div><b>${e(t.name)}</b><div class="sub">${t.legacy ? 'Registro manual' : 'Semana ' + t.week} · ${roleNames[t.role]} · ${t.referenceDate ? 'Fecha de referencia' : 'Límite'} ${e(t.due || 'Por definir')}</div></div><span class="tag ${taskStatus(t) === 'Vencida' ? 'bad' : taskStatus(t) === 'Realizada' ? 'good' : ''}">${taskStatus(t)}</span></div>${t.score !== '' && t.score != null ? `<p>Resultado: ${e(t.score)}/100 <b class="${+t.score >= 90 ? 'good' : 'bad'}">${+t.score >= 90 ? 'Aprobado' : 'No aprobado · requiere retroalimentación'}</b></p>` : ''}${t.attempts && t.attempts.length ? `<p class="sub">${t.attempts.length} registro(s) de resultado.</p>` : ''}${t.note ? `<p>${e(t.note)}</p>` : ''}${(p.active && (admin || t.status === 'pendiente' && t.opens <= today()) || admin && legacyFollowUp(p)) ? `<button data-task="${e(t.id)}">Registrar / actualizar</button>` : ''}</div>`).join('') || '<p class="muted">No hay actividades generadas.</p>'; }
function bindTasks(p) { $('dlg').querySelectorAll('[data-task]').forEach(b => b.onclick = () => editTask(p.id, b.dataset.task)); }
function openPerson(id) { var _b; const p = S.people.find(x => x.id === id); if (!p)
    return; const v = stats([p]); dialog(p.name, `<div class="split"><div><div class="muted">Nómina: ${e(p.payroll||'Sin registro')} · ${e(p.position)} · ${e(p.start)}</div><p>${e(((_b = S.programs.find(x => x.id === p.program)) === null || _b === void 0 ? void 0 : _b.name) || 'Sin programa')} · ${p.active ? 'Ciclo activo' : legacyFollowUp(p) ? 'Seguimiento manual · no activa recordatorios' : 'Ciclo sin activar'} · Cumplimiento ${pct(v.done, v.due)}</p></div>${admin ? `<div class="toolbar"><button id="editPerson">Editar</button>${eligible(p) && !p.followUp ? `<button class="primary" id="togglePerson">${p.active ? 'Pausar ciclo' : 'Activar cronograma'}</button>${!p.active && !p.tasks.length && norm(p.legacyStatus) !== 'COMPLETO' ? '<button id="manualFollowUp">Iniciar seguimiento manual</button>' : ''}` : ''}</div>` : ''}</div><p class="sub">${p.legacyArea ? `Área histórica: ${e(p.legacyArea)} · Departamento: ${e(p.legacyDepartment || '—')} · Zona histórica: ${e(p.legacyZone || 'Por validar')}` : ''}</p>${legacyFollowUp(p) ? '<p class="sub">Las actividades sin registro no se consideran incumplidas. Los módulos corresponden a campos del Excel y su aplicabilidad está pendiente de validar. Las fechas históricas agrupadas son solo referencias. No hay envío automático.</p>' : ''}<h3>Actividades</h3>${taskCards(p)}${admin ? `<h3>Datos históricos del Excel</h3><div class="hist">${Object.values(p.historic || {}).map(h => `<div><div class="sub">${e(h.label)}</div><b>${e(h.value)}</b></div>`).join('') || 'Sin antecedentes'}</div>` : ''}`); bindTasks(p); if (admin) {
    $('editPerson').onclick = () => editPerson(id);
    if ($('manualFollowUp'))
        $('manualFollowUp').onclick = async () => { if (confirm('¿Iniciar seguimiento manual con los plazos institucionales? Se verificará CUBO y no habrá recordatorios automáticos.'))
            if (await act('manualFollowUp', { id }))
                openPerson(id); };
    if ($('togglePerson'))
        $('togglePerson').onclick = async () => { if (!confirm(p.active ? '¿Pausar las notificaciones y el ciclo?' : '¿Activar las actividades? Se generarán desde la fecha de ingreso; las evidencias históricas no se convertirán automáticamente en tareas realizadas.'))
            return; if (await act(p.active ? 'pause' : 'activate', { id }))
            openPerson(id); };
} }
function editTask(id, tid) { const p = S.people.find(x => x.id === id), t = p.tasks.find(x => x.id === tid); dialog(t.name, `<p>${e(p.name)} · ${t.legacy ? 'Registro manual' : 'Semana ' + t.week} · ${e(t.due || 'Fecha por definir')}</p><form id="taskForm"><label>Estatus<select name="status"><option value="realizada">Realizada</option>${admin ? '<option value="pendiente">Pendiente</option><option value="no_aplica">No aplica</option>' : ''}${admin && t.legacy ? '<option value="sin_registro">Sin registro</option><option value="no_entregado">No entregado</option>' : ''}</select></label>${t.kind !== 'confirmacion' ? `<p class="sub">Instrumento digital pendiente de integrar. Registra el resultado del examen o checklist aplicado externamente.</p>${field('score', 'Calificación (0–100)', t.score, 'number')}` : ''}<label>Observaciones / referencia de evidencia<textarea name="note" rows="4">${e(t.note)}</textarea></label><div class="toolbar"><button type="button" id="backTask">Volver</button><button class="primary" type="submit">Guardar registro</button></div></form>`); $('taskForm').elements.status.value = t.status || 'pendiente'; $('backTask').onclick = () => openPerson(id); $('taskForm').onsubmit = async (ev) => { ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.target)); if (await act('complete', Object.assign(Object.assign({}, d), { id, task: tid })))
    openPerson(id); }; }
function mentors() { const list = (S.mentors || []).slice().sort((a, b) => a.zone.localeCompare(b.zone) || a.area.localeCompare(b.area) || a.name.localeCompare(b.name)); layout('Mentores', 'Los mentores activos ingresan al portal con su número de nómina.', `<div class="toolbar"><button class="primary" id="newMentor">+ Nuevo mentor</button><button id="histMentors">Asignaciones históricas</button><input id="mentorSearch" placeholder="Nombre, nómina, zona o área"><button onclick="copy26(MENTOR_URL70)">Copiar dirección del portal</button></div><div class="card scroll"><p>${list.length} mentores registrados</p><table><thead><tr><th>Mentor</th><th>Zona / área / puesto</th><th>Contacto</th><th>Estatus / revisión</th><th></th></tr></thead><tbody>${list.map(m => `<tr data-search="${e([m.name, m.payroll, m.zone, m.area, m.position].join(' ').toLowerCase())}"><td>${e(m.name)}<div class="sub">Nómina: ${e(m.payroll||'Por confirmar')}</div></td><td>${e(m.zone)} · ${e(m.area)}<br>${e(m.position)}</td><td>${e(m.phone || 'Sin teléfono')}<br>${e(m.email || 'Sin correo')}</td><td>${m.active ? 'Activo' : 'Inactivo'}${m.notes ? `<div class="sub">${e(m.notes)}</div>` : ''}</td><td><button data-mentor="${e(m.id)}">Editar</button></td></tr>`).join('')}</tbody></table></div><div class="card"><h3>Importar catálogo</h3><p>Agrega registros nuevos de Catalogo_Mentores_PRIVADO.json sin reemplazar mentores editados ni otros datos.</p><input type="file" id="mentorFile" accept=".json,application/json"><button id="importMentors">Importar</button></div>`); $('newMentor').onclick = () => editMentor(); $('histMentors').onclick = historicalMentors; $('mentorSearch').oninput = ev => { $('app').querySelectorAll('[data-search]').forEach(r => r.hidden = !r.dataset.search.includes(ev.target.value.toLowerCase())); }; $('app').querySelectorAll('[data-mentor]').forEach(b => b.onclick = () => editMentor(b.dataset.mentor)); $('importMentors').onclick = async () => { const f = $('mentorFile').files[0]; if (!f)
    return alert('Selecciona el catálogo JSON'); try {
    const d = JSON.parse(await f.text());
    await act('importMentors', d);
}
catch (err) {
    alert(err.message);
} }; }
function editMentor(id) { const m = (S.mentors || []).find(x => x.id === id) || { active: true }; dialog(id ? 'Editar mentor' : 'Nuevo mentor', `<form id="mentorForm"><div class="fields">${[['name', 'Nombre'], ['payroll', 'Nómina (necesaria para el portal)'], ['zone', 'Zona'], ['area', 'Área'], ['position', 'Puesto del programa'], ['role', 'Función (teoría/práctica/ambos, por confirmar)'], ['phone', 'Teléfono'], ['email', 'Correo'], ['route', 'Ruta documental'], ['supervisors', 'Jefes / contactos'], ['notes', 'Observaciones / revisión']].map(([k, l]) => field(k, l, m[k])).join('')}<label>Estatus<select name="active"><option value="yes" ${m.active ? 'selected' : ''}>Activo</option><option value="no" ${!m.active ? 'selected' : ''}>Inactivo</option></select></label></div><p class="sub">${e(m.source || 'Alta manual')}. Editar el catálogo no modifica el historial. El acceso requiere una nómina única y un mentor activo.</p><button type="submit" class="primary">Guardar mentor</button></form>`); $('mentorForm').onsubmit = async (ev) => { ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.target)); d.id = id || ''; d.active = d.active === 'yes'; if (await act('mentor', d))
    $('dlg').close(); }; }
function historicalMentors() { var _b; const m = {}; for (const p of S.people)
    for (const [k, em, r] of [['theory', 'theoryEmail', 'Teoría'], ['practice', 'practiceEmail', 'Práctica']])
        if (p[k]) {
            const key = p[k] + '|' + r;
            ((_b = m[key]) !== null && _b !== void 0 ? _b : (m[key] = { name: p[k], role: r, people: [], emails: new Set() })).people.push(p);
            if (p[em])
                m[key].emails.add(p[em]);
        } layout('Mentores', 'Asignaciones y correos por responsabilidad. Edita las asignaciones desde cada expediente.', `<div class="card scroll"><table><thead><tr><th>Mentor</th><th>Función</th><th>Asignaciones históricas y actuales</th><th>Ciclos activos</th><th>Correos registrados</th></tr></thead><tbody>${Object.values(m).sort((a, b) => a.name.localeCompare(b.name)).map(x => `<tr><td>${e(x.name)}</td><td>${x.role}</td><td>${x.people.length}</td><td>${x.people.filter(p => p.active).length}</td><td>${e([...x.emails].join(', ') || 'Por configurar')}</td></tr>`).join('')}</tbody></table></div>`); }
function programs() { layout('Programas', 'Matriz original de INDICADORES. Los cambios afectan nuevos cronogramas, no los ciclos ya generados.', `<div class="toolbar"><button class="primary" onclick="navigate('Instrumentos')">Crear desde índice institucional</button><button onclick="editProgram()">+ Programa manual histórico</button></div><div class="grid">${S.programs.map(p => `<div class="card"><h3>${e(p.name)}</h3><p>${e(p.zone || 'Zona pendiente')} · ${e(p.area || 'Área pendiente')} · ${e(p.position || p.name)}</p><p>${p.institutional ? '90 días · ' + (p.confirmed ? 'Calendario validado' : 'Borrador') : 'Matriz histórica · ' + p.weeks + ' semanas'} · ${p.tasks.length} actividades</p><button data-program="${e(p.id)}">Ver / editar</button></div>`).join('')}</div>`); $('app').querySelectorAll('[data-program]').forEach(b => b.onclick = () => editProgram(b.dataset.program)); }
let draft = [];
function editProgram(id) { const existing = S.programs.find(x => x.id === id); if (existing && existing.institutional)
    return editInstitutional(existing.templateId, id); const p = existing || { name: '', weeks: 12, tasks: [] }; draft = JSON.parse(JSON.stringify(p.tasks)); dialog('Programa de Mentoring', `<form id="programForm"><div class="fields">${field('name', 'Nombre del programa', p.name)}<label>Zona<select name="zone"><option value="">Por confirmar</option>${['NORTE', 'SUR'].map(z => `<option ${zoneKey(p.zone) === z ? 'selected' : ''}>${z}</option>`).join('')}</select></label>${field('area', 'Área (valor exacto CUBO)', p.area)}${field('position', 'Puesto (valor exacto CUBO)', p.position || p.name)}${field('weeks', 'Duración en semanas', p.weeks, 'number')}</div><p class="sub">Confirma responsables y semanas con Capital Humano. Evaluación y checklist permiten capturar resultados externos en esta versión.</p><div id="draft"></div><div class="toolbar"><button type="button" id="addTask">+ Actividad</button><button type="submit" class="primary">Guardar programa</button></div></form>`); drawDraft(); $('addTask').onclick = () => { collectDraft(); draft.push({ id: uid(), name: '', week: 1, role: 'teoria', kind: 'confirmacion' }); drawDraft(); }; $('programForm').onsubmit = async (ev) => { ev.preventDefault(); collectDraft(); const d = Object.fromEntries(new FormData(ev.target)); if (await act('program', { id: id || '', name: d.name, zone: d.zone, area: d.area, position: d.position, weeks: d.weeks, tasks: draft }))
    $('dlg').close(); }; }
function collectDraft() { const rows = $('draft').querySelectorAll('.activity'); rows.forEach((r, i) => { for (const k of ['name', 'week', 'role', 'kind'])
    draft[i][k] = r.querySelector(`[data-key="${k}"]`).value; }); }
function drawDraft() { $('draft').innerHTML = draft.map((t, i) => `<div class="activity"><div class="fields"><label>Actividad<input data-key="name" value="${e(t.name)}"></label><label>Semana<input data-key="week" type="number" min="1" value="${t.week}"></label><label>Responsable<select data-key="role">${Object.entries(roleNames).map(([k, v]) => `<option value="${k}" ${t.role === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label>Tipo<select data-key="kind">${['confirmacion', 'evaluacion', 'checklist'].map(k => `<option ${t.kind === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label></div><div class="split"><span class="sub">${e(t.source || 'Nueva actividad')}</span><button type="button" data-del="${i}">Eliminar</button></div></div>`).join(''); $('draft').querySelectorAll('[data-del]').forEach(b => b.onclick = () => { collectDraft(); draft.splice(+b.dataset.del, 1); drawDraft(); }); }
function settings() { layout('Configuración', 'Respaldo, conexión y registro de operaciones.', `<div class="card"><h2>Migración y continuidad</h2><p>Importa Importacion_Mentori_PRIVADO.json. Integra expedientes y evidencias por ID, conserva cambios existentes y prepara el seguimiento manual. No modifica el Excel ni CUBO.</p><input type="file" accept=".json,application/json" id="importFile"><div class="toolbar"><button id="importBtn" class="primary">Importar datos</button><button id="exportBtn">Descargar respaldo JSON</button></div></div><div class="card"><h2>Fuente laboral CUBO</h2><p>Consulta exclusiva de la fuente oficial. No modifica los trabajadores en CUBO.</p><button id="cuboStatus">Verificar conexión</button><div id="cuboResult"></div></div><div class="card"><h2>Recordatorios (deshabilitados)</h2><p>${server ? 'Envíos automáticos bloqueados en esta etapa; solo previsualización.' : 'Envíos deshabilitados en esta etapa.'}</p><label style="display:flex;flex-direction:row;align-items:center"><input type="checkbox" style="width:auto" id="notify" ${S.config.notifications ? 'checked' : ''} disabled> Habilitar correos automáticos</label><div class="toolbar"><button id="saveNotify" disabled>Guardar configuración</button><button id="preview">Previsualizar destinatarios y pendientes</button></div><div id="previewBox"></div></div><div class="card"><h2>Bitácora</h2><div class="scroll"><table><thead><tr><th>Fecha</th><th>Actor</th><th>Operación</th></tr></thead><tbody>${S.log.slice(-100).reverse().map(l => `<tr><td>${e(l.at)}</td><td>${e(l.actor)}</td><td>${e(l.detail)}</td></tr>`).join('')}</tbody></table></div></div>`); $('cuboStatus').onclick = async () => { try {
    if (!server)
        throw Error('Disponible únicamente en Apps Script');
    const r = await apiCall('cuboStatus');
    $('cuboResult').textContent = r.name + ' (Google Sheets) · Corte: ' + (r.cutoff||'—') + ' · Última revisión: ' + (r.lastReview||r.modified) + ' · ' + r.mode;
}
catch (err) {
    $('cuboResult').textContent = err.message;
} }; $('importBtn').onclick = async () => { const f = $('importFile').files[0]; if (!f)
    return alert('Selecciona el archivo JSON.'); try {
    const d = JSON.parse(await f.text());
    if (confirm('¿Integrar la información del 9 de diciembre sin reemplazar registros existentes?'))
        await act('mergeContinuity', d);
}
catch (err) {
    alert(err.message);
} }; $('exportBtn').onclick = async () => {const b=$('exportBtn');b.disabled=true;try{const data=server?(await apiCall('fullBackup30')).backup:S; if(!data||!Array.isArray(data.people))throw Error('Respaldo incompleto');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download='Mentori_respaldo_PRIVADO.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500);}catch(err){notice(err.message,true);}finally{b.disabled=false;}}; $('saveNotify').onclick = () => { if ($('notify').checked && !confirm('¿Habilitar el envío real de correos a las direcciones configuradas?'))
    return; act('settings', { notifications: $('notify').checked }); }; $('preview').onclick = async () => { try {
    const g = server ? await apiCall('preview') : reminders(S);
    $('previewBox').innerHTML = Object.entries(g).map(([to, t]) => `<div class="activity"><b>${e(to)}</b> · ${t.length} pendientes${t.map(x => `<div class="sub">${e(x.name)} · ${e(x.task)} · ${e(x.due)}</div>`).join('')}</div>`).join('') || '<p>No hay destinatarios con actividades pendientes.</p>';
}
catch (err) {
    notice(err.message, true);
} }; }
function myTasks() { layout('Mis actividades', 'Consulta las actividades asignadas a tu cuenta corporativa.', S.people.map(p => `<div class="card"><h2>${e(p.name)}</h2><p>${e(p.position)} · ${e(p.start)}</p><button data-person="${e(p.id)}">Ver actividades</button></div>`).join('') || '<p>No hay actividades asignadas.</p>'); $('app').querySelectorAll('[data-person]').forEach(b => b.onclick = () => openPerson(b.dataset.person)); }
function mentorSelect(k, label, id, legacy) { return `<label>${label}<select name="${k}"><option value="">${e(legacy ? 'Histórico: ' + legacy : 'Por asignar')}</option>${(S.mentors || []).filter(m => m.active || m.id === id).map(m => `<option value="${e(m.id)}" ${m.id === id ? 'selected' : ''}>${e(m.name)} · ${e(m.zone)} · ${e(m.area)}</option>`).join('')}</select></label>`; }
function lookupPerson() { dialog('Inscribir desde CUBO', `<form id="cuboForm"><label>Número de nómina<input name="payroll" inputmode="numeric" required></label><button class="primary">Consultar CUBO</button><p id="lookupStatus" class="sub"></p></form>`); $('cuboForm').onsubmit = async (ev) => { ev.preventDefault(); const n = new FormData(ev.target).get('payroll'); const st = $('lookupStatus'); st.textContent = 'Consultando fuente laboral…'; try {
    if (!server)
        throw Error('La consulta requiere Apps Script');
    const r = await apiCall('cuboLookup', { payroll: n });
    if (!r.person)
        throw Error('Nómina no encontrada');
    if (r.person.employment !== 'A' || r.person.end)
        throw Error('Trabajador no activo según CUBO');
    const p = Object.assign(Object.assign({}, r.person), { start: today(), cuboLookup55:r });
    const matches = S.programs.filter(pg => pg.institutional && pg.confirmed && matchProgram(pg, p));
    if (matches.length === 1)
        p.program = matches[0].id;
    editPerson(undefined, p);
    const f = $('personForm');
    for (const k of ['payroll', 'name', 'company', 'employment', 'end'])
        if (f.elements[k])
            f.elements[k].readOnly = true;
    // La tarjeta CUBO muestra la fuente vigente, el corte y las correcciones por campo.
}
catch (err) {
    st.textContent = err.message;
} }; }
function dominio75_(t){return /(^|-)DOM$/.test(str(t.id))||/FM-GRH-049|DOMINIO (DEL |DE )?PUESTO/.test(norm(t.name+' '+str(t.source)));}
function instruments(){
 const c=MENTORI_CATALOG;
 layout('Instrumentos y programas','Elige un puesto para revisar su checklist o configurar el calendario del curso.',
 '<div class="card"><h2>Checklists de desempeño</h2><p class="sub">El mismo formato aplica a ambas zonas. El mentor de práctica lo completa en cada revisión.</p>'+
 c.checklists.map((v,i)=>`<div class="activity split"><div><b>${e(v.position)}</b><div class="sub">${e(v.code)} · ${v.questions.length} puntos</div></div><button data-check75="${i}">Consultar</button></div>`).join('')+
 '</div><div class="card"><h2>Programas por zona</h2><p>Acuerdo hasta el día 7. Sesiones y checklists en los días 30, 60 y 90. La aprobación de exámenes requiere 90%.</p>'+
 c.programs.map(x=>`<div class="activity split"><div><b>${e(x.zone+' · '+x.position+' '+x.specialty)}</b><div class="sub">${e(x.area)} · Inducción y ${x.topics.length-1} módulos${x.final?' · Final':''}</div><p class="sub">${e(x.notes)}</p></div><button data-template="${e(x.id)}">Configurar</button></div>`).join('')+
 `</div><details class="card"><summary>Documentación y pendientes</summary>${c.missing.map(x=>'<p>'+e(x)+'</p>').join('')}<a href="${e(c.inventory)}" target="_blank" rel="noopener">Inventario original</a></details>`);
 $('app').querySelectorAll('[data-check75]').forEach(b=>b.onclick=()=>previewChecklist(+b.dataset.check75));
 $('app').querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>editInstitutional(b.dataset.template));
}
function previewChecklist(i=0){
 const c=MENTORI_CATALOG.checklists[i];
 dialog(c.code+' · '+c.position,`<p>R1, R2 y R3 · Cumple / No cumple</p><ol>${c.questions.map(q=>'<li class="activity">'+e(q)+'</li>').join('')}</ol><p>Retroalimentación y compromisos</p>`);
}


function editInstitutional(tid, id) { const c = MENTORI_CATALOG.programs.find(x => x.id === tid); if (!c)
    return; const p = S.programs.find(x => x.id === id) || {}; const existing = Object.fromEntries((p.tasks || []).filter(t=>tid!=='VC'||t.kind!=='evaluacion'||institutionalTemplate(c).some(r=>r.id===t.id&&norm(r.name)===norm(t.name))).map(t => [t.id, t.dueDay])); const rows = institutionalTemplate(c); dialog('Programa institucional — ' + c.area + ' ' + c.zone, `<form id="institutionalForm"><p>${e(c.notes)}</p><div class="fields">${field('name', 'Nombre visible', p.name || c.position + ' · ' + c.zone + (c.specialty ? ' · ' + c.specialty : ''))}${field('area', 'Área exacta del CUBO', p.area || '')}${field('position', 'Puesto exacto del CUBO', p.position || '')}</div><p>Zona: <b>${e(c.zone)}</b> · Especialidad: <b>${e(c.specialty || 'No aplica')}</b>. No se deducen equivalencias del CUBO.</p><p class="sub">Días contados desde ingreso al grupo. Los días fijos provienen del procedimiento; el acuerdo vence a más tardar el día 7 y se adelanta si se programa antes la inducción. Los restantes deben validarse. Mientras estén vacíos, el programa queda como borrador y no genera cronograma.</p>${rows.map(t => `<div class="activity"><div class="split"><div><b>${e(t.name)}</b><div class="sub">${e(roleNames[t.role])} · ${e(t.source)}</div></div>${t.fixedDay !== null ? `<b>Día ${t.fixedDay}${t.id.endsWith('-AC') ? ' (máximo)' : ''}</b>` : `<label>Día de vencimiento<input style="width:120px" name="${e(t.id)}" type="number" min="0" max="90" value="${e(existing[t.id])}" placeholder="Pendiente"></label>`}</div></div>`).join('')}<label style="display:flex;flex-direction:row;align-items:center"><input style="width:auto" type="checkbox" name="confirmed" ${p.confirmed ? 'checked' : ''}> Confirmo identidad del programa, especialidad, secuencia y calendario completo para registro externo.</label><p class="sub">No habilita exámenes digitales ni envío de mensajes. Las calificaciones se capturan del instrumento aplicado externamente.</p><button class="primary" type="submit">Guardar programa</button></form>`); $('institutionalForm').onsubmit = async (ev) => { ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.target)); const days = {}; rows.filter(t => t.fixedDay === null).forEach(t => days[t.id] = d[t.id]); if (await act('institutionalProgram', { id: id || '', templateId: tid, name: d.name, area: d.area, position: d.position, days, confirmed: d.confirmed === 'on' }))
    $('dlg').close(); }; }
let selectedWeek = weekUI26(today()).start, followMode = 'vigentes', followSearch = '', followArea = '', followZone = '', followMentor = '', commMode = 'semana';
function weekUI26(day) { const d = new Date(day + 'T12:00:00Z').getUTCDay(); const start = plus(day, -((d + 6) % 7)); return { start, end: plus(start, 6) }; }
function dateUI26(d) { if (!goodDate(d))
    return 'Por definir'; return new Date(d + 'T12:00:00Z').toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); }
function followUI26(p) { return eligible(p) && norm(p.legacyStatus) !== 'COMPLETO' && (p.active || legacyFollowUp(p)); }
function ageUI26(p) { const d = p.groupEntry || p.start; return goodDate(d) ? Math.floor((Date.parse(today() + 'T12:00:00Z') - Date.parse(d + 'T12:00:00Z')) / 86400000) : null; }
function weekAge26(p) { const d = ageUI26(p); return d === null ? 'Por definir' : d < 0 ? 'Por iniciar' : d > 90 ? 'Fuera de plazo' : 'Semana ' + Math.min(13, Math.floor(d / 7) + 1); }
function zoneUI26(p) { return p.zone || p.legacyZone || 'Por confirmar'; }
function areaUI26(p) { return p.area || p.legacyArea || 'Por confirmar'; }
function openUI26(t) { return !['realizada', 'no_aplica'].includes(t.status); }
function weekTasksUI26(p, w) { return (p.tasks || []).filter(t => goodDate(t.due) && t.due >= w.start && t.due <= w.end).sort((a, b) => a.due.localeCompare(b.due)); }
function evUI26(p, t) { return (S.evidences || []).filter(x => x.personId === p.id && x.taskId === t.id).slice(-1)[0]; }
function status27(p,t){if(t.espera75)return t.espera75;const ev=evUI26(p,t);if(ev&&ev.status==='firmas')return 'Por firmar';if(ev&&ev.status==='revision')return 'Por validar';if(t.status==='realizada')return 'Realizada';if(t.status==='no_aplica')return 'No aplica';if(!goodDate(t.due))return 'Por definir';if(t.due<today())return 'Retrasada';if(t.due>weekUI26(today()).end)return 'Programada';return 'Pendiente';}
function tagUI26(p,t){const label=status27(p,t),cls=label==='Realizada'?'good':label==='Retrasada'?'bad':['Por firmar','Por validar','Pendiente'].includes(label)?'warn':'';return `<span class="tag ${cls}">${e(label)}</span>${label==='Retrasada'&&t.status==='sin_registro'?'<div class="sub">Sin evidencia registrada</div>':''}`;}
function isoWeek27(day){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));const y=new Date(Date.UTC(d.getUTCFullYear(),0,1));return Math.ceil((((d-y)/86400000)+1)/7);}
function weekToolbar26(){return `<div class="weekbar"><button onclick="moveWeek26(-7)" aria-label="Semana anterior">‹</button><div><b>${dateUI26(selectedWeek)} – ${dateUI26(plus(selectedWeek,6))}</b><div class="sub">Semana ${isoWeek27(selectedWeek)} · ${selectedWeek===weekUI26(today()).start?'Actual':'Seleccionada'}</div></div><button onclick="moveWeek26(7)" aria-label="Semana siguiente">›</button><label class="weekpick27">Elegir semana<input type="date" aria-label="Elegir semana" value="${e(selectedWeek)}" onchange="chooseWeek27(this.value)"></label><button onclick="currentWeek26()">Esta semana</button></div>`;}
function chooseWeek27(v){if(goodDate(v)){selectedWeek=weekUI26(v).start;render();}}
function moveWeek26(n) { selectedWeek = plus(selectedWeek, n); render(); }
function currentWeek26() { selectedWeek = weekUI26(today()).start; render(); }
const oldRender26 = render;
render = function () { const detail=$('dlg');if(detail.open&&detail.classList.contains('inline271'))detail.close();document.body.classList.toggle('follow271',page==='Seguimiento'&&admin);const pages = ['Inicio', 'Seguimiento', 'Mentores', 'Comunicaciones', 'Administración']; $('nav').innerHTML = pages.map(p => `<button class="${page === p || p === 'Administración' && ['Colaboradores', 'Programas', 'Instrumentos','Evaluaciones','AsignacionesRH','ConfiguracionRH'].includes(page) ? 'sel' : ''}" data-page="${e(p)}">${e(p==='Seguimiento'?'Seguimiento de mentes':p==='Comunicaciones'?'Comunicaciones mentor':p==='Colaboradores'?'Mentes':p)}</button>`).join(''); $('nav').querySelectorAll('button').forEach(b => b.onclick = () => navigate(b.dataset.page)); if (!admin) {
    myTasks();
    return;
} const fn = { Dashboard: dashboard26, Inicio: dashboard26, Seguimiento: follow26, Colaboradores: people, Mentores: mentors26, Programas: programs, Instrumentos: instruments, Evaluaciones: examBank28, AsignacionesRH: rhPanel59, Comunicaciones: communications26, ConfiguracionRH: settings26, 'Administración': rhPanel59 }[page] || dashboard26; fn(); };
let agendaScope27='vigentes',agendaStatus27='',agendaZone27='',agendaArea27='',agendaMentor27='',agendaType27='',processFilter27='';
function typeAgenda27(t){return t.kind==='evaluacion'?'Evaluaciones del mente':t.kind==='checklist'?'Checklists':norm(t.name).includes('SESION')?'Sesiones':norm(t.name).includes('ACUERDO')?'Acuerdos':'Otras actividades';}
function ageAt27(p,day){const start=p.groupEntry||p.start;return goodDate(start)?Math.floor((Date.parse(day+'T12:00:00Z')-Date.parse(start+'T12:00:00Z'))/86400000):null;}
function personMentors27(p){return [p.theory,p.practice].filter(Boolean).length?[...new Set([p.theory,p.practice].filter(Boolean))]:['Por asignar'];}
function select27(id,values,current,label){return `<label>${e(label)}<select id="${id}"><option value="">Todos</option>${values.map(v=>`<option value="${e(v)}" ${v===current?'selected':''}>${e(v)}</option>`).join('')}</select></label>`;}
function agendaRows27(rows){return rows.length?`<div class="scroll"><table class="agenda27"><thead><tr><th>Mente / nómina / puesto</th><th>Actividad / responsable</th><th>Fecha</th><th>Estado</th><th></th></tr></thead><tbody>${rows.map(({p,t})=>`<tr><td><b>${e(p.name)}</b><div class="sub">Nómina: ${e(p.payroll||'Sin registro')}</div><div class="sub">${e(p.position)} · ${e(zoneUI26(p))}</div></td><td><b>${e(t.name)}</b><div class="sub">${e(t.role==='practica'?p.practice||'Mentor de práctica por asignar':t.role==='teoria'?p.theory||'Mentor de teoría por asignar':p.name)}</div></td><td>${dateUI26(t.due)}${t.referenceDate?' <span title="Fecha del Excel, pendiente de validación">*</span>':''}</td><td>${tagUI26(p,t)}</td><td><button data-agenda-person="${e(p.id)}" data-agenda-task="${e(t.id)}">Ver / registrar</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">No hay actividades con estos filtros.</p>';}
function dashboard26(){const w={start:selectedWeek,end:plus(selectedWeek,6)},all=S.people.filter(followUI26),current=all.filter(p=>ageUI26(p)!==null&&ageUI26(p)>=0&&ageUI26(p)<=90),outside=all.filter(p=>ageUI26(p)>90);const people=all.filter(p=>(agendaScope27==='todos'||agendaScope27==='fuera'&&ageUI26(p)>90||agendaScope27==='vigentes'&&ageUI26(p)!==null&&ageUI26(p)>=0&&ageUI26(p)<=90)&&(!agendaZone27||zoneUI26(p)===agendaZone27)&&(!agendaArea27||areaUI26(p)===agendaArea27)&&(!agendaMentor27||personMentors27(p).includes(agendaMentor27)));const rows=people.flatMap(p=>(p.tasks||[]).filter(t=>!t.espera75).map(t=>({p,t})));const weekly=rows.filter(x=>taskWeekUI27(x.t,w)),backlog=rows.filter(x=>goodDate(x.t.due)&&x.t.due<w.start&&x.t.due<today()&&!['Realizada','No aplica'].includes(status27(x.p,x.t))),undated=rows.filter(x=>!goodDate(x.t.due)&&openUI26(x.t));const visible=x=>(!agendaStatus27||agendaStatus27==='Por atender'&&['Pendiente','Programada','Por firmar','Por validar'].includes(status27(x.p,x.t))||status27(x.p,x.t)===agendaStatus27)&&(!agendaType27||typeAgenda27(x.t)===agendaType27);const sort=(a,b)=>String(a.t.due).localeCompare(String(b.t.due))||a.p.name.localeCompare(b.p.name);const done=weekly.filter(x=>status27(x.p,x.t)==='Realizada').length,pending=weekly.filter(x=>['Pendiente','Programada','Por firmar','Por validar'].includes(status27(x.p,x.t))).length,late=weekly.filter(x=>status27(x.p,x.t)==='Retrasada').length,lateTotal=late+backlog.filter(x=>status27(x.p,x.t)==='Retrasada').length;const totals=['Evaluaciones','Sesiones','Checklists','Acuerdos','Otras actividades'].map(k=>{const a=weekly.filter(x=>typeAgenda27(x.t)===k);return [k,a.length,a.filter(x=>status27(x.p,x.t)==='Realizada').length,a.filter(x=>status27(x.p,x.t)==='Retrasada').length]}).filter(x=>x[1]);
 layout('Agenda semanal de Mentoring','Consulta las actividades por fecha y atiende los registros retrasados sin perder el historial.',`${weekToolbar26()}<div class="split"><span><b>${current.length}</b> vigentes · <b>${outside.length}</b> fuera de plazo por revisar</span><button class="primary" onclick="navigate('Comunicaciones')">Preparar WhatsApp</button></div><div class="card"><div class="toolbar filters27"><label>Procesos<select id="agendaScope27"><option value="vigentes">Vigentes (90 días)</option><option value="fuera">Fuera de plazo</option><option value="todos">Todos en seguimiento</option></select></label>${select27('agendaZone27',[...new Set(all.map(zoneUI26))].sort(),agendaZone27,'Zona')}${select27('agendaArea27',[...new Set(all.map(areaUI26))].sort(),agendaArea27,'Área')}${select27('agendaMentor27',[...new Set(all.flatMap(personMentors27))].sort(),agendaMentor27,'Mentor')}${select27('agendaStatus27',['Realizada','Por atender','Pendiente','Retrasada','Programada','Por firmar','Por validar','No aplica','Por definir'],agendaStatus27,'Estado')}${select27('agendaType27',['Evaluaciones','Sesiones','Checklists','Acuerdos','Otras actividades'],agendaType27,'Actividad')}<button id="resetAgenda27">Limpiar filtros</button></div></div><div class="grid metricgrid"><button class="card metricbtn27" data-status27="">${metricInner26('Programadas en la semana',weekly.length,people.length+' expedientes en el filtro')}</button><button class="card metricbtn27" data-status27="Realizada">${metricInner26('Realizadas',done,'De la semana')}</button><button class="card metricbtn27" data-status27="Por atender">${metricInner26('Pendientes / por atender',pending,'Incluye firmas y actividades futuras')}</button><button class="card metricbtn27 late27" data-status27="Retrasada">${metricInner26('Retrasadas',lateTotal,late+' de esta semana · '+(lateTotal-late)+' anteriores')}</button></div><div class="card"><h2>Actividades programadas</h2><div class="scroll"><table><thead><tr><th>Tipo</th><th>Programadas</th><th>Realizadas</th><th>Retrasadas</th></tr></thead><tbody>${totals.map(([k,n,r,l])=>`<tr class="clickrow" data-type27="${e(k)}"><td><b>${e(k)}</b></td><td>${n}</td><td class="good">${r}</td><td class="bad">${l}</td></tr>`).join('')}</tbody></table></div><h3>Detalle de la semana (${weekly.filter(visible).length})</h3>${agendaRows27(weekly.filter(visible).sort(sort))}</div><div class="card"><h2>Arrastre de semanas anteriores (${backlog.filter(visible).length})</h2><p class="sub">Los retrasos permanecen hasta registrar una entrega, justificar no aplica o completar la firma. * Fecha recuperada del Excel; retraso de registro no demuestra que la actividad no se realizó.</p>${agendaRows27(backlog.filter(visible).sort(sort))}</div><details class="card"><summary>Actividades sin fecha o aplicabilidad confirmada (${undated.filter(visible).length})</summary>${agendaRows27(undated.filter(visible).sort(sort))}</details><p class="sub">Estado actual del registro; al consultar semanas anteriores no se reconstruye una fotografía histórica. Se conservan fechas y resultados originales.</p>`);
 $('agendaScope27').value=agendaScope27;for(const [id,set] of [['agendaScope27',v=>agendaScope27=v],['agendaZone27',v=>agendaZone27=v],['agendaArea27',v=>agendaArea27=v],['agendaMentor27',v=>agendaMentor27=v],['agendaStatus27',v=>agendaStatus27=v],['agendaType27',v=>agendaType27=v]])$(id).onchange=()=>{set($(id).value);dashboard26();};$('resetAgenda27').onclick=()=>{agendaStatus27=agendaZone27=agendaArea27=agendaMentor27=agendaType27='';agendaScope27='vigentes';dashboard26();};$('app').querySelectorAll('[data-status27]').forEach(b=>b.onclick=()=>{agendaStatus27=b.dataset.status27;dashboard26();});$('app').querySelectorAll('[data-type27]').forEach(b=>b.onclick=()=>{agendaType27=agendaType27===b.dataset.type27?'':b.dataset.type27;dashboard26();});$('app').querySelectorAll('[data-agenda-person]').forEach(b=>b.onclick=()=>{const p=S.people.find(x=>x.id===b.dataset.agendaPerson),t=p.tasks.find(x=>x.id===b.dataset.agendaTask);openActivity27(p,t);});}
function taskWeekUI27(t,w){return goodDate(t.due)&&t.due>=w.start&&t.due<=w.end;}
function openActivity27(p,t){dialog(p.name,`<p>Nómina: ${e(p.payroll||'Sin registro')} · ${e(p.position)} · ${e(zoneUI26(p))}</p>${taskUI26(p,t)}<button id="fullExp27">Ver expediente completo</button>`);bindTasks27(p);$('fullExp27').onclick=()=>openPerson(p.id);}
function bindTasks27(p){$('dlg').querySelectorAll('[data-task26]').forEach(b=>b.onclick=()=>editTask(p.id,b.dataset.task26));$('dlg').querySelectorAll('[data-date26]').forEach(b=>b.onclick=()=>schedule26(p,p.tasks.find(t=>t.id===b.dataset.date26)));$('dlg').querySelectorAll('[data-ev26]').forEach(b=>b.onclick=()=>evidenceUI26(p,b.dataset.ev26));}
function metricInner26(n, v, sub) { return `<div class="muted">${e(n)}</div><div class="metric">${e(v)}</div><div class="sub">${e(sub)}</div>`; }
function follow26() { const list = S.people.filter(followUI26), opts = (arr, selected) => arr.map(x => `<option ${x === selected ? 'selected' : ''} value="${e(x)}">${e(x)}</option>`).join(''); layout('Seguimiento de mentes', 'Abre el expediente para registrar actividades, calificaciones y evidencias.', `${weekToolbar26()}<div class="toolbar"><input id="fSearch" placeholder="Nombre, nómina o puesto" value="${e(followSearch)}"><select id="fMode">${[['vigentes', 'Vigentes (90 días)'], ['semana', 'Con actividad esta semana'], ['fuera', 'Fuera de plazo'], ['todos', 'Todos en seguimiento']].map(([v, l]) => `<option value="${v}" ${v === followMode ? 'selected' : ''}>${l}</option>`).join('')}</select><select id="fZone"><option value="">Todas las zonas</option>${opts([...new Set(list.map(zoneUI26))].sort(), followZone)}</select><select id="fArea"><option value="">Todas las áreas</option>${opts([...new Set(list.map(areaUI26))].sort(), followArea)}</select><select id="fMentor"><option value="">Todos los mentores</option>${opts([...new Set(list.flatMap(personMentors27))].sort(), followMentor)}</select><button class="primary" onclick="lookupPerson()">+ Inscribir</button><button onclick="navigate('Colaboradores')">Histórico / todos</button></div><div class="card" id="followTable26"></div>`); for (const [id, key] of [['fSearch', 'search'], ['fMode', 'mode'], ['fArea', 'area'], ['fZone', 'zone'], ['fMentor', 'mentor']]) {
    $(id)[id === 'fSearch' ? 'oninput' : 'onchange'] = () => { const v = $(id).value; if (key === 'search')
        followSearch = v; if (key === 'mode')
        followMode = v; if (key === 'area')
        followArea = v; if (key === 'zone')
        followZone = v; if (key === 'mentor')
        followMentor = v; drawFollow26(); };
} drawFollow26(); }
function processWeek27(p,t){const start=p.groupEntry||p.start;if(!goodDate(start)||!goodDate(t.due))return null;const days=ageAt27(p,t.due);return days<0?null:Math.max(1,Math.ceil(days/7));}
function processTasks27(p,n){return (p.tasks||[]).filter(t=>processWeek27(p,t)===n).sort((a,b)=>String(a.due).localeCompare(String(b.due)));}
function weekCell27(p,n){const list=processTasks27(p,n);if(!list.length)return '<td class="wkempty27">·</td>';const states=list.map(t=>status27(p,t));const bad=states.filter(s=>s==='Retrasada').length,complete=states.filter(s=>s==='Realizada'||s==='No aplica').length;const type=bad?'late':complete===list.length?'done':states.some(s=>s==='Pendiente'||s==='Por firmar'||s==='Por validar')?'pending':'future';return `<td><button class="wkcell27 ${type}" data-wperson27="${e(p.id)}" data-wprocess27="${n}" title="${e('Semana '+n+': '+complete+' de '+list.length+' cerradas, '+bad+' retrasadas')}">${complete}/${list.length}${bad?' !':''}</button></td>`;}
function openProcess27(p,n){const list=processTasks27(p,n);dialog(p.name+' · Semana '+n,`<p>Nómina: ${e(p.payroll||'Sin registro')} · ${e(p.position)} · ${e(zoneUI26(p))} · Inicio ${dateUI26(p.groupEntry||p.start)}</p>${list.map(t=>taskUI26(p,t)).join('')||'<p>Sin actividad fechada.</p>'}<div class="toolbar"><button id="fullExp27">Expediente completo</button></div>`);bindTasks27(p);$('fullExp27').onclick=()=>openPerson(p.id);}
function drawFollow26(){const detail=$('dlg');if(detail.open&&detail.classList.contains('inline271'))detail.close();const w={start:selectedWeek,end:plus(selectedWeek,6)},q=norm(followSearch),list=S.people.filter(followUI26).filter(p=>(!q||norm([p.name,p.payroll,p.position].join(' ')).includes(q))&&(!followArea||areaUI26(p)===followArea)&&(!followZone||zoneUI26(p)===followZone)&&(!followMentor||personMentors27(p).includes(followMentor))&&(followMode==='todos'||followMode==='vigentes'&&ageUI26(p)!==null&&ageUI26(p)>=0&&ageUI26(p)<=90||followMode==='fuera'&&ageUI26(p)>90||followMode==='semana'&&weekTasksUI26(p,w).length)&&(!processFilter27||processTasks27(p,Number(processFilter27)).length));list.sort((a,b)=>a.name.localeCompare(b.name));$('followTable26').innerHTML=`<div class="split"><b>${list.length} mentes</b><label>Semana del proceso con actividades<select id="procFilter27"><option value="">Todas (1–13)</option>${Array.from({length:13},(_,i)=>`<option value="${i+1}" ${String(i+1)===processFilter27?'selected':''}>Semana ${i+1}</option>`).join('')}</select></label></div><p class="sub">Selecciona un mente o una celda: sus actividades se abrirán debajo del cronograma. El número indica registros cerrados / programados.</p><div class="legend27"><span class="wkcell27 done">Realizadas</span><span class="wkcell27 late">Retrasadas</span><span class="wkcell27 pending">Pendientes / firmas</span><span class="wkcell27 future">Programadas</span><span>· Sin fecha en esa semana</span></div><div class="matrixscroll27" tabindex="0" aria-label="Cronograma de 13 semanas; desplaza horizontalmente si es necesario"><table class="matrix27"><thead><tr><th>Mente / nómina / puesto</th><th>Semana actual</th>${Array.from({length:13},(_,i)=>`<th>S${i+1}</th>`).join('')}<th>Sin fecha</th><th>Fuera S13</th></tr></thead><tbody>${list.map(p=>`<tr><td><button class="namebtn27" data-open="${e(p.id)}"><b>${e(p.name)}</b><div class="sub">Nómina: ${e(p.payroll||'Sin registro')}</div><div class="sub">${e(p.position)} · ${e(zoneUI26(p))}</div></button></td><td>${e(weekAge26(p))}</td>${Array.from({length:13},(_,i)=>weekCell27(p,i+1)).join('')}<td>${(p.tasks||[]).filter(t=>processWeek27(p,t)===null).length}</td><td>${(p.tasks||[]).filter(t=>processWeek27(p,t)>13).length}</td></tr>`).join('')}</tbody></table></div>${!list.length?'<p>No hay coincidencias.</p>':''}`;$('procFilter27').onchange=()=>{processFilter27=$('procFilter27').value;drawFollow26();};$('followTable26').querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openPerson(b.dataset.open));$('followTable26').querySelectorAll('[data-wperson27]').forEach(b=>b.onclick=()=>{const p=S.people.find(x=>x.id===b.dataset.wperson27);openProcess27(p,Number(b.dataset.wprocess27));});}
const oldOpen26 = openPerson;
openPerson = function (id) { const p = S.people.find(x => x.id === id); if (!p)
    return; if (!followUI26(p)) {
    oldOpen26(id);
    return;
} const tasks = (p.tasks || []).slice(), w = { start: selectedWeek, end: plus(selectedWeek, 6) }, thisWeek = weekTasksUI26(p, w), past = tasks.filter(t => goodDate(t.due) && t.due < w.start).sort((a, b) => b.due.localeCompare(a.due)), future = tasks.filter(t => goodDate(t.due) && t.due > w.end).sort((a, b) => a.due.localeCompare(b.due)), undated = tasks.filter(t => !goodDate(t.due)), closed = tasks.filter(t => !openUI26(t)), j = (S.jefaturas || []).find(x => x.personId === p.id); dialog(p.name, `<div class="split"><div><b>Nómina: ${e(p.payroll||'Sin registro')} · ${e(p.position)}</b><p class="sub">${e(areaUI26(p))} · ${e(zoneUI26(p))} · ${weekAge26(p)} · Inicio ${dateUI26(p.groupEntry || p.start)}</p></div><button onclick="editPerson('${e(p.id)}')">Editar expediente</button></div><div class="fields"><div class="activity"><b>Mentor de teoría</b><p>${e(p.theory || 'Por asignar')}</p></div><div class="activity"><b>Mentor de práctica</b><p>${e(p.practice || 'Por asignar')}</p></div><div class="activity"><b>Jefe del mentor</b><p>${e(j ? j.name : 'Por asignar')}</p><button id="jefe26">Asignar / editar</button></div></div><p class="sub">Avance documentado: ${closed.length} de ${tasks.length} registros, incluidos campos históricos por validar. No equivale a calificación del programa.</p>${progress(closed.length, tasks.length)}<h3>Semanas del proceso</h3><div class="weekchips27">${Array.from({length:13},(_,i)=>`<button data-person-week27="${i+1}">S${i+1} · ${processTasks27(p,i+1).length}</button>`).join('')}</div><h3>Semana calendario seleccionada · ${dateUI26(w.start)} – ${dateUI26(w.end)}</h3>${thisWeek.map(t => taskUI26(p, t)).join('') || '<p class="muted">Sin actividad fechada en esta semana.</p>'}<details ${past.some(openUI26) ? 'open' : ''}><summary>Actividades anteriores · ${past.length}</summary>${past.map(t => taskUI26(p, t)).join('')}</details><details><summary>Próximas actividades · ${future.length}</summary>${future.map(t => taskUI26(p, t)).join('')}</details><details><summary>Sin fecha / por confirmar aplicabilidad · ${undated.length}</summary>${undated.map(t => taskUI26(p, t)).join('')}</details><details><summary>Historial original del Excel</summary><div class="hist">${Object.values(p.historic || {}).map(h => `<div><div class="sub">${e(h.label)}</div><b>${e(h.value)}</b></div>`).join('')}</div></details><div class="toolbar"><button id="closeCycle26">Cerrar proceso</button></div>`); $('dlg').querySelectorAll('[data-person-week27]').forEach(b=>b.onclick=()=>openProcess27(p,Number(b.dataset.personWeek27))); $('jefe26').onclick = () => editChief26(p, j); $('closeCycle26').onclick = () => closeCycleUI26(p); $('dlg').querySelectorAll('[data-task26]').forEach(b => b.onclick = () => editTask(p.id, b.dataset.task26)); $('dlg').querySelectorAll('[data-date26]').forEach(b => b.onclick = () => schedule26(p, p.tasks.find(t => t.id === b.dataset.date26))); $('dlg').querySelectorAll('[data-ev26]').forEach(b => b.onclick = () => evidenceUI26(p, b.dataset.ev26)); $('dlg').scrollTop = 0; };
function taskUI26(p, t) { const ev = evUI26(p, t), blocked = ev && ['firmas', 'revision'].includes(ev.status); return `<div class="activity"><div class="split"><b>${e(t.name)}</b>${tagUI26(p, t)}</div><div class="sub">${dateUI26(t.due)}${t.referenceDate ? ' · referencia del Excel' : ''} · ${e(t.kind==='evaluacion'?'Mente · registro de evaluación':roleNames[t.role])}${t.score !== '' && t.score != null ? ' · ' + e(t.score) + '/100' : ''}</div>${t.note ? `<p class="sub">${e(t.note)}</p>` : ''}<div class="toolbar">${!blocked && !t.espera75 && !examAssignmentUI28(p,t) && !examLastUI28(p,t) ? `<button data-task26="${e(t.id)}">Registrar / actualizar</button>` : ''}${t.kind==='evaluacion'&&openUI26(t)&&!blocked?`<button data-person="${e(p.id)}" data-task="${e(t.id)}" onclick="examAssignUI28(this.dataset.person,this.dataset.task)">${examAssignmentUI28(p,t)?'Instrumento asignado':'Asignar evaluación al mente'}</button>${examFeedbackUI28(p,t)?`<button data-person="${e(p.id)}" data-task="${e(t.id)}" onclick="examReleaseUI28(this.dataset.person,this.dataset.task)">Registrar retroalimentación</button>`:''}`:''}${openUI26(t) && !blocked ? `<button data-date26="${e(t.id)}">Confirmar fecha</button>` : ''}${ev ? `<button data-ev26="${e(ev.id)}">Ver evidencia / firmas</button>` : ''}</div></div>`; }
function editChief26(p, j) { dialog('Jefe del mentor', `<form id="chiefForm26">${field('name', 'Nombre', j && j.name)}${field('phone', 'Teléfono WhatsApp (10 dígitos)', j && j.phone)}<p class="sub">Confirma identidad y teléfono antes de habilitar su enlace de firma.</p><button class="primary">Guardar</button></form>`); $('chiefForm26').onsubmit = async (ev) => { ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.target)); if (await action26('jefatura', Object.assign(Object.assign({}, d), { id: p.id })))
    openPerson(p.id); }; }
function schedule26(p, t) { dialog('Confirmar fecha — ' + t.name, `<form id="dateForm26">${field('due', 'Fecha programada', t.due, 'date')}<label>Motivo / respaldo<textarea name="note" required></textarea></label><p class="sub">Conserva la evidencia histórica. La fecha se usará para seguimiento y avisos.</p><button class="primary">Guardar fecha</button></form>`); $('dateForm26').onsubmit = async (ev) => { ev.preventDefault(); const d = Object.fromEntries(new FormData(ev.target)); if (await action26('reschedule', Object.assign(Object.assign({}, d), { id: p.id, task: t.id })))
    openPerson(p.id); }; }
function closeCycleUI26(p) { dialog('Cerrar proceso', `<form id="closeForm26"><p>Conserva los resultados y deja de generar avisos. No certifica automáticamente las actividades sin registro.</p><label>Motivo de cierre<textarea name="note" required></textarea></label><label style="flex-direction:row"><input type="checkbox" name="ack" required style="width:auto"> Confirmo que revisé el expediente y las evidencias pendientes.</label><button class="primary">Cerrar proceso</button></form>`); $('closeForm26').onsubmit = async (ev) => { ev.preventDefault(); if (await action26('closeCycle', { id: p.id, note: new FormData(ev.target).get('note') })) {
    $('dlg').close();
    render();
} }; }
function evidenceUI26(p, id) { const ev = (S.evidences || []).find(x => x.id === id); if (!ev)
    return; const t = p.tasks.find(t => t.id === ev.taskId); dialog('Evidencia — ' + t.name, `<p>${e(ev.status)} · ${e(ev.created)}</p>${(S.responses || []).filter(r => r.evidenceId === id).map(r => `<div class="activity"><b>${e(fieldDisplay43_(r.field))}</b><p>${e(r.value)}</p></div>`).join('')}<h3>Firmas registradas</h3>${(S.signatures || []).filter(r => r.evidenceId === id).map(r => `<p>${e(roleDisplay43_(r.role))} · ${e(r.name)} · ${e(r.at)}</p>`).join('')}${ev.pdfId ? `<p><a href="https://drive.google.com/file/d/${encodeURIComponent(ev.pdfId)}/view" target="_blank" rel="noopener">Abrir PDF privado</a></p>` : ''}${ev.status === 'revision' ? `<form id="validateForm26"><h3>Validar evidencia</h3>${t.kind !== 'confirmacion' ? field('score', 'Calificación validada (0–100)', ev.score, 'number') : ''}<label>Motivo / validación de la entrega<textarea name="note" required></textarea></label><button class="primary">Confirmar revisión</button></form>` : ''}${['firmas', 'revision'].includes(ev.status) ? '<button id="cancelEv26">Anular evidencia (con motivo)</button>' : ''}<button id="backEv26">Volver al expediente</button>`); if ($('cancelEv26'))
    $('cancelEv26').onclick = async () => { const note = prompt('Motivo de anulación. Se conservará el registro y los archivos.'); if (note && await action26('cancelEvidence', { id, note }))
        openPerson(p.id); }; $('backEv26').onclick = () => openPerson(p.id); if ($('validateForm26'))
    $('validateForm26').onsubmit = async (x) => { x.preventDefault(); if (await action26('validateEvidence', Object.assign(Object.assign({}, Object.fromEntries(new FormData(x.target))), { id })))
        openPerson(p.id); }; }
async function action26(action,data){if(busy){notice('Hay una operación en curso. Espera su resultado.',true);return null;}busy=true;try{if(!server)throw Error('Esta operación requiere Apps Script.');const r=await apiCall(action,data);if(!r||r.error||r.ok===false)throw Error(r&&r.error||'Respuesta incompleta de Apps Script.');if(r.state){S=r.state;admin=r.admin;markLive30();}else if(r.ok===true&&Number.isInteger(r.revision)){S.revision=r.revision;S.communications=r.communications||S.communications;S.accesses=r.accesses||S.accesses;markLive30();}else throw Error('Respuesta de guardado no reconocida. Recarga antes de repetir.');return r.result||{};}catch(err){const msg=(err&&err.message)||String(err);notice(msg,true);alert(msg);return null;}finally{busy=false;}}
function mentors26() { mentors(); const w = { start: weekUI26(today()).start, end: weekUI26(today()).end }; const list = S.people.filter(followUI26), groups = {}; for (const p of list) {
    for (const [role, n, id] of [['Teoría', p.theory, p.theoryId], ['Práctica', p.practice, p.practiceId]]) {
        if (!n && !id)
            continue;
        const m = (S.mentors || []).find(x => x.id === id), name = m ? m.name : n;
        if (!name)
            continue;
        const key = norm(name);
        if (!groups[key])
            groups[key] = { name, people: new Set(), pending: 0 };
        groups[key].people.add(p.id);
        groups[key].pending += weekTasksUI26(p, w).filter(t => openUI26(t) && (t.kind!=='evaluacion'||examFeedbackUI28(p,t)) && t.role === (role === 'Teoría' ? 'teoria' : 'practica')).length;
    }
} const g = Object.values(groups).sort((a, b) => b.pending - a.pending || a.name.localeCompare(b.name)); $('app').insertAdjacentHTML('afterbegin', `<div class="card"><div class="split"><h2>Mentores con mentes en seguimiento</h2><button class="primary" onclick="navigate('Comunicaciones')">Preparar WhatsApp</button></div><div class="scroll"><table><thead><tr><th>Mentor</th><th>Mentes asignados</th><th>Registros pendientes de esta semana</th></tr></thead><tbody>${g.map(x => `<tr><td><b>${e(x.name)}</b></td><td>${x.people.size}</td><td>${x.pending}</td></tr>`).join('')}</tbody></table></div><p class="sub">Incluye asignaciones históricas por nombre; confirma el teléfono antes de generar enlaces.</p></div>`); }
function settings26(){
 settings();
 // Convert each technical section to a collapsed accordion, moving existing DOM nodes
 // so the original event handlers, inputs, authorizations and results remain available.
 for(const card of Array.from($('app').children).filter(el=>el.classList.contains('card'))){
  const title=card.querySelector('h2');if(!title)continue;
  const details=document.createElement('details'),summary=document.createElement('summary');
  details.className='card adminConfig62';summary.textContent=title.textContent;
  title.remove();card.replaceWith(details);details.append(summary,...Array.from(card.childNodes));
 }
}
async function communications26(){layout('Comunicaciones mentor','Actividades de la semana actual, retrasos anteriores y firmas pendientes por destinatario.',`<div class="card"><div class="split"><div><b>Semana del ${dateUI26(weekUI26(today()).start)} al ${dateUI26(weekUI26(today()).end)}</b><p class="sub">Enlace del portal configurado internamente. Envío asistido; confirma el envío después de hacerlo. Los mentores reciben la misma dirección del portal e ingresan con su nómina. Mentes y jefaturas conservan enlaces individuales cuando les corresponda firmar.</p></div><div class="toolbar"><button id="refreshComm26">Actualizar destinatarios</button><button onclick="directSignatures28()">Firmas del mente · entrega directa</button></div></div><label>Tipo de mensaje<select id="commMode26"><option value="semana">Lunes · actividades pendientes y retrasos</option><option value="pendientes">Jueves · recordatorio de pendientes y retrasos</option></select></label></div><div id="commList26" class="card">Consultando destinatarios…</div><div class="card"><h2>Bitácora de comunicaciones</h2>${commLog61_().map(c=>`<div class="activity"><b>${e(c.recipient)}</b> · ${e(c.status)}<div class="sub">${e(c.created)} · Semana ${e(c.week)}</div>${str(c.recipient).startsWith('mentor:')?'':`<button data-revoke26="${e(c.recipient)}">Revocar enlace actual</button>`}${c.status==='Preparado'?` <button data-sent26="${e(c.id)}">Confirmar envío realizado</button>`:''}</div>`).join('')||'<p>No hay mensajes preparados.</p>'}</div>`);$('commMode26').value=commMode;$('commMode26').onchange=()=>{commMode=$('commMode26').value;loadQueue26();};$('refreshComm26').onclick=loadQueue26;$('app').querySelectorAll('[data-revoke26]').forEach(b=>b.onclick=async()=>{if(confirm('¿Revocar el enlace personal actual de este destinatario? Dejará de funcionar inmediatamente.')&&await action26('portalRevoke',{recipient:b.dataset.revoke26}))communications26();});$('app').querySelectorAll('[data-sent26]').forEach(b=>b.onclick=async()=>{if(confirm('¿Confirmas que enviaste el mensaje?')&&await action26('portalSent',{id:b.dataset.sent26}))communications26();});await loadQueue26();}
function payrollLabel281(id){const p=S.people.find(x=>x.id===id);return p&&p.payroll?' · Nómina: '+e(p.payroll):'';}
async function loadQueue26() { if (!$('commList26'))
    return; try {
    if (!server)
        throw Error('Disponible en Apps Script después de configurar el portal.');
    const r = await apiCall('portalQueue', { mode: commMode }); if(!r||r.error||!Array.isArray(r.groups))throw Error(r&&r.error||'Respuesta de destinatarios incompleta.');if(r.state&&r.state.revision>=S.revision){S=r.state;markLive30();}
    if (!$('commList26'))
        return;
    const w = weekUI26(today());
    const nuevos=[],retrasados=[];
    r.groups.forEach((g,i)=>(g.items.some(x=>x.late)?retrasados:nuevos).push({g,i}));
    const groupCard=({g,i})=>`<div class="activity"><div class="split"><div><b>${e(g.name)}</b><div class="sub">${e(g.phone)} · ${g.items.filter(x=>!x.late).length} por atender · ${g.items.filter(x=>x.late).length} retrasadas</div></div><button class="primary" data-group26="${i}">Preparar WhatsApp</button></div><details><summary>Ver ${g.items.length} actividades</summary>${g.items.map(t => `<div class="taskline">${e(t.name)}${payrollLabel281(t.personId)} · ${e(t.task)}${t.sign ? ' — firmar' : ''}${t.late?' · Retrasada':''}${t.reference ? ' · verificar registro del Excel' : ''}<div class="sub">${dateUI26(t.due)} · ${e(roleNames[t.role] || t.role)}</div></div>`).join('')}</details></div>`;
    $('commList26').innerHTML = `<div class="grid"><div class="activity"><div class="muted">Mensajes nuevos</div><div class="metric good">${nuevos.length}</div></div><div class="activity"><div class="muted">Mensajes retrasados</div><div class="metric bad">${retrasados.length}</div></div></div><p class="sub">Cada destinatario aparece una sola vez. Si tiene actividades nuevas y retrasadas, se incluyen juntas en el mensaje de retrasos.</p><h2>Mensajes nuevos</h2>${nuevos.map(groupCard).join('')||'<p class="muted">No hay mensajes nuevos.</p>'}<h2>Mensajes retrasados</h2>${retrasados.map(groupCard).join('')||'<p class="muted">No hay mensajes retrasados.</p>'}<details ${r.missing.length ? 'open' : ''}><summary>${r.missing.length} actividades sin responsable o teléfono confirmado</summary>${r.missing.map(t => `<div class="activity">${e(t.name)}${payrollLabel281(t.personId)} · ${e(t.task)}<div class="sub">${e(roleNames[t.role] || t.role)} · ${e(t.reason)}</div><button data-person-missing="${e(t.personId)}">Revisar expediente</button></div>`).join('')}</details>`;
    $('commList26').querySelectorAll('[data-group26]').forEach(b => b.onclick = () => prepare26(r.groups[+b.dataset.group26]));
    $('commList26').querySelectorAll('[data-person-missing]').forEach(b => b.onclick = () => openPerson(b.dataset.personMissing));
}
catch (err) {
    if ($('commList26'))
        $('commList26').textContent = err.message || String(err);
} }
async function prepare26(g) { if (!confirm('Confirma que '+g.phone+' pertenece a '+g.name+'.')) return;
    const r=await action26('portalGrant',{recipient:g.key,mode:commMode});if(!r)return;
    const wa='https://wa.me/'+encodeURIComponent(r.phone)+'?text='+encodeURIComponent(r.message);
    dialog('WhatsApp — '+r.recipient,`<p>${r.portalMentor70?'Se comparte el portal único de mentores. El mentor ingresa únicamente con su número de nómina.':(r.reused?'Se reutilizó el enlace personal.':'Se generó el enlace personal.')+' Vigente hasta '+e(dateUI26(String(r.expires||'').slice(0,10)))+'. No reenviar a otras personas.'}</p><label>Mensaje<textarea id="msg26" readonly rows="8">${e(r.message)}</textarea></label><div class="toolbar"><button id="copyMsg26">Copiar mensaje</button><a class="linkbutton" href="${e(wa)}" target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a><button class="primary" id="confirmSent26">Confirmar envío</button></div><p class="sub">Abrir WhatsApp no confirma el envío. Presiona Confirmar envío únicamente después de enviarlo.</p>`);
    $('copyMsg26').onclick=()=>copy26(r.message);$('confirmSent26').onclick=async()=>{if(!confirm('¿Ya enviaste el mensaje?'))return;if(await action26('portalSent',{id:r.id})){$('dlg').close();communications26();}};
}
function copy26(v) { if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(v).then(() => notice('Copiado.')).catch(() => prompt('Copia el texto:', v));
else
    prompt('Copia el texto:', v); }
let portalToken26='',portalData26=null,portalBusy26=false;
function portalCall26(action,data){return new Promise((resolve,reject)=>{let finished=false;const timer=setTimeout(()=>done(reject,Error('No hubo respuesta del portal. Si estabas guardando, actualiza antes de repetir.')),90000);function done(cb,v){if(finished)return;finished=true;clearTimeout(timer);cb(v);}try{google.script.run.withSuccessHandler(raw=>{try{if(typeof raw!=='string')throw Error('Respuesta inválida del portal. Actualiza Mentoring.');const r=JSON.parse(raw);if(!r||!Array.isArray(r.items)||!r.week)throw Error('El portal recibió una respuesta incompleta.');done(resolve,r);}catch(err){done(reject,err);}}).withFailureHandler(err=>done(reject,Error(err&&err.message||String(err)))).portalTransport273(action,Object.assign({},data,{token:portalToken26}));}catch(err){done(reject,err);}});}
async function portalLogin26(token){if(portalBusy26)return;portalBusy26=true;portalToken26=token;$('nav').innerHTML='';$('identity').textContent='Portal de participantes';layout('Mis actividades','Acceso personal desde WhatsApp.', '<div class="card portalcard"><p>Consultando tus actividades…</p></div>');try{portalData26=await portalCall26('get',{});portalHome26();}catch(err){layout('No se pudo abrir el enlace',e(err.message||String(err)),'<div class="card portalcard"><p>Si el enlace fue revocado o corresponde a una versión anterior, solicita uno nuevo a Desarrollo de Talento.</p><button class="primary" id="retryPersonal273">Reintentar</button></div>');$('retryPersonal273').onclick=()=>portalLogin26(portalToken26);}finally{portalBusy26=false;}}
function portalClose273(){portalToken26='';portalData26=null;layout('Portal cerrado','Para volver a consultar tus actividades, abre tu enlace personal desde WhatsApp.','');}
function portalHome26() { layout('Mis actividades', 'Semana ' + dateUI26(portalData26.week.start) + ' – ' + dateUI26(portalData26.week.end), `<div class="toolbar"><button id="reloadPortal26">Actualizar</button><button onclick="portalClose273()">Cerrar portal</button></div>${portalData26.items.map((t, i) => `<div class="card portalcard"><b>${e(t.name)}</b><p>${e(t.position)} · ${e(t.task)}</p><p class="sub">${dateUI26(t.due)}${t.reference ? ' · Fecha de referencia' : ''}</p>${t.notice ? `<p class="sub">${e(t.notice)}</p>` : ''}<button class="primary fullbtn" data-portal-item="${i}">${t.feedback ? 'Registrar retroalimentación' : t.sign ? 'Revisar y firmar' : t.type === 'resultado' ? 'Registrar resultado' : t.type === 'checklist056' ? 'Evaluar y firmar' : 'Completar y firmar'}</button></div>`).join('') || '<div class="card portalcard"><h2>No tienes actividades pendientes</h2><p>Si falta alguna actividad, contacta a Desarrollo de Talento.</p></div>'}`); $('reloadPortal26').onclick = async () => { try {
    portalData26 = await portalCall26('get', {});
    portalHome26();
}
catch (err) {
    alert(err.message);
} }; $('app').querySelectorAll('[data-portal-item]').forEach(b => b.onclick = () => portalForm26(portalData26.items[+b.dataset.portalItem])); }
function portalForm26(t) { if(t.feedback)return mentorFeedbackPortal28(t); const signRole = t.role === 'jefe' ? 'Jefe del mentor' : t.role === 'menti' ? 'Mente' : 'Responsable'; layout(e(t.task), `${e(t.name)} · ${dateUI26(t.due)}`, `<div class="card portalcard"><form id="portalForm26">${t.notice ? `<p class="sub">${e(t.notice)}</p>` : ''}${t.sign ? `${t.answers.map(r => `<div class="activity"><b>${e(fieldDisplay43_(r.field))}</b><p>${e(r.value || 'Por completar por el jefe')}</p></div>`).join('')}${t.signatures.map(r => `<p class="sub">Firma registrada: ${e(roleDisplay43_(r.role))} · ${e(r.name)}</p>`).join('')}${t.role === 'jefe' && t.type === 'sesion' ? '<label>Retroalimentación para el mente por parte de Jefe del mentor<textarea name="feedback" required maxlength="1800" rows="4"></textarea></label>' : ''}` : t.fields.map((f, i) => /^checklist0(5[6-9]|6[0-2])$/.test(t.type) && i < t.fields.length - 1 ? `<div class="activity"><b>${i + 1}. ${e(fieldDisplay43_(f))}</b><label>Resultado<select name="q${i}" required><option value="">Selecciona</option><option>Cumple</option><option>No cumple</option></select></label></div>` : `<label>${e(fieldDisplay43_(f))}<textarea name="q${i}" rows="3" maxlength="1800" ${t.type === 'sesion' && i === 7 ? 'disabled placeholder="Lo completará el jefe del mentor"' : 'required'}></textarea></label>`).join('')}${!t.sign && t.type === 'resultado' ? '<label>Calificación (0–100)<input name="score" type="number" min="0" max="100" step="0.01" required></label>' : ''}<h3>Firma manuscrita · ${e(signRole)}</h3><p class="sub">Dibuja tu firma con el dedo. Tu firma se incorporará al registro junto con fecha, identidad y rol. No firmes por otra persona.</p><canvas id="signature26" width="600" height="180" aria-label="Área para dibujar firma"></canvas><button type="button" id="clearSig26">Limpiar firma</button><label style="flex-direction:row;align-items:start;margin:14px 0"><input type="checkbox" name="consent" required> Confirmo que revisé la información y acepto firmar este registro.</label><div class="toolbar"><button type="button" onclick="portalHome26()">Volver</button><button class="primary" id="submitPortal26">Guardar y firmar</button></div><p class="bad" id="portalFormError26" role="alert"></p></form></div>`); const c = $('signature26'), ctx = c.getContext('2d'); ctx.fillStyle = 'white'; ctx.fillRect(0, 0, c.width, c.height); ctx.strokeStyle = '#17283c'; ctx.lineWidth = 3; ctx.lineCap = 'round'; let drawing = false, drawn = false; const pt = ev => { const r = c.getBoundingClientRect(); return [(ev.clientX - r.left) * c.width / r.width, (ev.clientY - r.top) * c.height / r.height]; }; c.onpointerdown = ev => { ev.preventDefault(); drawing = true; c.setPointerCapture(ev.pointerId); ctx.beginPath(); ctx.moveTo(...pt(ev)); }; c.onpointermove = ev => { if (!drawing)
    return; ctx.lineTo(...pt(ev)); ctx.stroke(); drawn = true; }; c.onpointerup = c.onpointercancel = () => { drawing = false; }; $('clearSig26').onclick = () => { ctx.fillStyle = 'white'; ctx.fillRect(0, 0, c.width, c.height); drawn = false; }; $('portalForm26').onsubmit = async (ev) => { ev.preventDefault(); if (portalBusy26)
    return; const err = $('portalFormError26'); if (!drawn) {
    err.textContent = 'Dibuja tu firma antes de guardar.';
    return;
} if (!confirm('¿Confirmas que deseas registrar y firmar esta actividad?'))
    return; portalBusy26 = true; $('submitPortal26').disabled = true; const f = new FormData(ev.target); try {
    const r = await portalCall26('submit', { personId: t.personId, taskId: t.taskId, evidenceId: t.evidenceId, form75:t.type, answers: t.sign ? [] : t.fields.map((_, i) => f.get('q' + i) || ''), score: f.get('score') || '', feedback: f.get('feedback') || '', signature: c.toDataURL('image/png'), consent: f.has('consent') });
    portalData26 = r;
    portalHome26();
    notice(r.status === 'firmas' ? 'Guardado. Falta la firma de los demás participantes.' : r.status === 'revision' ? 'Guardado. Desarrollo de Talento revisará la evidencia.' : 'Actividad registrada y firmada.');
}
catch (ex) {
    err.textContent = ex.message || String(ex);
    if($('submitPortal26'))$('submitPortal26').disabled = false;
}
finally {
    portalBusy26 = false;
} }; }
// V0.2.8 — evaluaciones de aprendizaje, acceso común sin PIN.
const MENTI_URL28='https://ecosistemarh.github.io/UniECO/mentori.html';
let mentiSession28='',mentiData28=null,mentiBusy28=false;
function mentiCall28(action,data){return new Promise((resolve,reject)=>{let finished=false;const timer=setTimeout(()=>done(reject,Error('Sin respuesta. Actualiza antes de repetir un envío.')),90000);function done(fn,v){if(finished)return;finished=true;clearTimeout(timer);fn(v);}try{google.script.run.withSuccessHandler(raw=>{try{const r=JSON.parse(raw);if(!r||typeof r!=='object')throw Error('Respuesta inválida.');done(resolve,r);}catch(err){done(reject,err);}}).withFailureHandler(err=>done(reject,Error(err&&err.message||String(err)))).mentiTransport28(action,Object.assign({},data||{},{token:mentiSession28}));}catch(err){done(reject,err);}});}
function mentiLogin28(){mentiSession28='';mentiData28=null;$('nav').innerHTML='';$('identity').textContent='Portal del mente';layout('Mis evaluaciones','Ingresa tu número de nómina.',`<div class="card portalcard"><form id="mentiLogin28"><label>Número de nómina<input name="payroll" type="text" inputmode="numeric" pattern="[0-9]{1,12}" maxlength="12" autocomplete="off" required></label><div class="toolbar"><button class="primary fullbtn" id="mentiEnter28">Ingresar</button></div><p class="bad" role="alert" id="mentiError28"></p></form><p class="sub">Usa únicamente tu propia nómina. Para revisar o firmar documentos, solicita el enlace individual a tu mentor.</p></div>`);$('mentiLogin28').onsubmit=async ev=>{ev.preventDefault();if(mentiBusy28)return;mentiBusy28=true;$('mentiEnter28').disabled=true;try{const r=await mentiCall28('login',{payroll:new FormData(ev.target).get('payroll')});if(!r.token)throw Error('Respuesta de acceso incompleta.');mentiValidate302(r,String(new FormData(ev.target).get('payroll')).trim());mentiSession28=r.token;mentiData28=r;mentiHome28();}catch(err){$('mentiError28').textContent=err.message||String(err);$('mentiEnter28').disabled=false;}finally{mentiBusy28=false;}};}
function mentiValidate302(r,payroll){if(!r||!r.person||typeof r.person.name!=='string'||!r.person.name.trim()||String(r.person.payroll)!==String(payroll)||!Array.isArray(r.items))throw Error('No se recibió el expediente completo. Actualiza Mentoring o ingresa nuevamente.');return r;}
function mentiHome28(msg){
 const p=mentiData28.person,items=mentiData28.items;
 const done=items.filter(t=>t.status==='Realizada').length,ready=items.filter(t=>t.canOpen).length,locked=items.filter(t=>['Por habilitar','Por confirmar'].includes(t.status)).length;
 const profile=[p.position,p.area,p.zone?'Zona '+p.zone:'',p.specialty].filter(Boolean).map(e).join(' · ');
 layout('Mis evaluaciones','Consulta y presenta las evaluaciones de tu programa.',`<div class="card portalcard"><div class="split" style="align-items:flex-start"><div><h2 style="margin:0 0 5px">${e(p.name)}</h2><p style="margin:0 0 5px"><b>Nómina: ${e(p.payroll)}</b></p><p class="sub" style="margin:0 0 10px">${profile}</p></div><button id="mentiLogout28">Salir</button></div>${!p.programConfirmed?'<p class="sub">Tu programa está pendiente de confirmación. Se muestran los módulos registrados en tu expediente.</p>':''}<p><b>${done} realizadas · ${ready} disponibles · ${locked} por habilitar o confirmar</b></p><button id="mentiRefresh28">Actualizar</button>${msg?`<p class="good" role="status">${e(msg)}</p>`:''}</div><div class="card portalcard"><h2 style="margin-top:0">Evaluaciones del programa</h2>${items.length?items.map(t=>`<div class="activity"><div class="split"><b>${e(t.title)}</b><span class="${t.status==='Realizada'?'good':t.status==='Retrasada'?'bad':t.canOpen?'':'muted'}">${e(t.status)}</span></div><p class="sub">${t.due?e(dateUI26(t.due))+(t.referenceDate?' · fecha de referencia':''):'Sin fecha límite confirmada'}${t.score!==''?' · Calificación: '+e(t.score)+'%':''}</p>${t.canOpen?`<button class="primary fullbtn" data-menti-task="${e(t.id)}">Realizar examen</button>`:t.status==='Realizada'?'':`<button class="fullbtn" disabled>${t.status==='Programada'?'Próximamente':t.status==='En retroalimentación'?'Pendiente de retroalimentación':'No habilitado'}</button>`}${t.detail?`<p class="sub">${e(t.detail)}</p>`:''}</div>`).join(''):'<p>Aún no hay módulos registrados en tu expediente. Desarrollo de Talento debe confirmar tu programa.</p>'}</div><p class="bad" id="mentiError28" role="alert"></p>`);
 $('mentiLogout28').onclick=()=>{mentiCall28('logout',{}).catch(()=>{});mentiLogin28();};
 $('mentiRefresh28').onclick=async()=>{if(mentiBusy28)return;mentiBusy28=true;const btn=$('mentiRefresh28');btn.disabled=true;const session=mentiSession28;try{const r=mentiValidate302(await mentiCall28('list',{}),p.payroll);if(session!==mentiSession28)return;mentiData28=r;mentiHome28('Información actualizada.');}catch(err){if(session===mentiSession28&&$('mentiError28'))$('mentiError28').textContent=err.message;}finally{mentiBusy28=false;btn.disabled=false;}};
 $('app').querySelectorAll('[data-menti-task]').forEach(b=>b.onclick=async()=>{if(mentiBusy28)return;mentiBusy28=true;b.disabled=true;const session=mentiSession28;try{const ex=await mentiCall28('open',{taskId:b.dataset.mentiTask});if(session===mentiSession28)mentiExam28(ex);}catch(err){if(session===mentiSession28&&$('mentiError28'))$('mentiError28').textContent=err.message;b.disabled=false;}finally{mentiBusy28=false;}});
}
function mentiExam28(ex){layout(e(ex.title),'Responde todas las preguntas. Calificación mínima: 90%.',`<div class="card portalcard"><form id="mentiExamForm28">${ex.questions.map((q,i)=>`<fieldset class="activity" style="min-width:0"><legend><b>${i+1}. ${e(q.prompt)}</b></legend>${q.options.map((op,j)=>`<label style="display:flex;flex-direction:row;align-items:flex-start;gap:9px;padding:9px 0;color:var(--ink);font-size:15px"><input style="width:auto;margin-top:4px;flex:none" type="radio" name="q${i}" value="${j+1}" required><span>${e(op)}</span></label>`).join('')}</fieldset>`).join('')}<div class="toolbar"><button type="button" id="mentiBack28">Volver</button><button class="primary" id="mentiSubmit28">Enviar evaluación</button></div><p class="bad" role="alert" id="mentiError28"></p></form></div>`);$('mentiBack28').onclick=()=>mentiHome28();$('mentiExamForm28').onsubmit=async ev=>{ev.preventDefault();if(mentiBusy28||!confirm('¿Confirmas que deseas enviar tus respuestas?'))return;mentiBusy28=true;$('mentiSubmit28').disabled=true;const f=new FormData(ev.target);try{const r=await mentiCall28('submit',{taskId:ex.taskId,examId:ex.examId,submission:ex.submission,answers:ex.questions.map((q,i)=>({id:q.id,selected:Number(f.get('q'+i))}))});mentiData28=mentiValidate302(r,mentiData28.person.payroll);layout(r.approved?'Evaluación aprobada':'Evaluación no aprobada',e(ex.title),`<div class="card portalcard"><h2 class="${r.approved?'good':'bad'}">${e(r.score)}%</h2><p>${r.approved?'Tu calificación quedó registrada.':'Tu resultado quedó registrado. Recibe retroalimentación de tu mentor antes de repetir la evaluación.'}</p><button class="primary fullbtn" id="mentiResult28">Volver a mis evaluaciones</button></div>`);$('mentiResult28').onclick=()=>mentiHome28();}catch(err){$('mentiError28').textContent=err.message||String(err);$('mentiSubmit28').disabled=false;}finally{mentiBusy28=false;}};}
function examModuleUI28(t){const n=norm(t.name);if(n.includes('EXAMEN FINAL'))return 'final';if(n.includes('INDUCCION AL AREA'))return '0';const m=n.match(/^MODULO\s+(\d+)\b/);return m?String(Number(m[1])):'';}
function examProgramUI28(p,ex){const rec=rhRecord59_(S,p);if(rec.templateId&&!rec.academicPending){const chosen=MENTORI_CATALOG.programs.find(c=>c.id===rec.templateId);return !!(chosen&&zoneKey(chosen.zone)===zoneKey(p.zone)&&chosen.id===ex.templateId);}const r=S.config&&S.config['cuboPerfil55:'+p.id];if(r&&r.curriculum)p={...p,...r.curriculum};const c=MENTORI_CATALOG.programs.find(x=>x.id===ex.templateId);return !!(c&&zoneKey(p.zone)===zoneKey(c.zone)&&norm(p.area)===norm(c.area)&&norm(p.position)===norm(c.position)&&norm(p.specialty)===norm(c.specialty));}
function compatibleUI75(p,ex){return examProgramUI28(p,ex)||(ex.templateId==='CS'&&examProgramUI28(p,{templateId:'CN'}));}
function examAssignmentUI28(p,t){return (S.examAssignments||[]).find(a=>a.personId===p.id&&a.taskId===t.id);}
function examLastUI28(p,t){return (S.examAnswers||[]).filter(x=>x.personId===p.id&&x.taskId===t.id).slice(-1)[0];}
function examFeedbackUI28(p,t){const a=examAssignmentUI28(p,t),last=examLastUI28(p,t);return !!(a&&last&&!last.approved&&a.feedbackAttempt!==last.attemptId&&openUI26(t));}
function examRoster29(exams,assign){const roster=S.people.filter(followUI26).map(p=>{const items=(p.tasks||[]).filter(t=>t.kind==='evaluacion').map(t=>{const a=assign.find(x=>x.personId===p.id&&x.taskId===t.id),ex=a&&exams.find(x=>x.id===a.examId&&x.status==='publicado');if(!ex||!compatibleUI75(p,ex)||examModuleUI28(t)!==ex.module)return null;const opens=goodDate(t.opens)?t.opens:goodDate(t.due)?weekUI26(t.due).start:'';return {t,ex,ready:!t.espera75&&openUI26(t)&&!examFeedbackUI28(p,t)&&(!opens||opens<=today())};}).filter(Boolean);return {p,items,ready:items.filter(i=>i.ready).length};}).filter(r=>r.items.length).sort((a,b)=>b.ready-a.ready||a.p.name.localeCompare(b.p.name));return `<div class="card"><h2>Mentes con exámenes asignados</h2><p class="sub">Consulta las nóminas que ya pueden ingresar al portal. Los exámenes no habilitados no aparecen como registros de evaluación.</p><div class="tablewrap" style="max-height:none;overflow-x:auto;overflow-y:visible"><table><thead><tr><th>Mente / nómina</th><th>Programa</th><th>Asignados</th><th>Disponibles</th></tr></thead><tbody>${roster.map(r=>`<tr><td><b>${e(r.p.name)}</b><div class="sub">Nómina: ${e(r.p.payroll)}</div></td><td>${e([r.p.zone,r.p.area,r.p.position,r.p.specialty].filter(Boolean).join(' · '))}</td><td>${r.items.length}</td><td>${r.ready}</td></tr>`).join('')||'<tr><td colspan="4">Sin asignaciones confirmadas.</td></tr>'}</tbody></table></div></div>`;}
function examBank28(){const exams=S.exams||[],assign=S.examAssignments||[];layout('Evaluaciones del mente','Banco de instrumentos y acceso común por nómina.',`<div class="card"><div class="split"><div><h2>Portal del mente</h2><p>Comparte esta misma dirección con todos los mentes. No se envían WhatsApp de evaluación al mente.</p></div><button class="primary" id="copyMenti28">Copiar enlace</button><a href="${MENTI_URL28}" target="_blank" rel="noopener">Abrir portal</a></div><p class="sub">La nómina no es una credencial secreta. El portal solo permite consultar y presentar evaluaciones, no visualizar expedientes ni firmar documentos.</p></div><div class="grid">${metric('Instrumentos en borrador',exams.filter(x=>x.status==='borrador').length)}${metric('Publicados',exams.filter(x=>x.status==='publicado').length)}${metric('Asignaciones',assign.length)}</div>${examRoster29(exams,assign)}<div class="card"><div class="split"><h2>Banco de evaluaciones</h2><button id="newExam28" class="primary">Nuevo examen</button></div><p class="sub">Revisa cada pregunta, su respuesta y sus puntos con la fuente original. Los exámenes publicados se asignan automáticamente cuando coinciden con el programa y el módulo. Los borradores no se muestran a los mentes. CCETH comparte el banco Sur en ambas zonas. Los instrumentos anteriores de Norte se conservan para consulta. Valida las claves propuestas de Refrigeración y Servicios Generales antes de publicar. Los Word sin puntos usan ponderación provisional de 1 punto por pregunta; los PDF conservan los puntos originales.</p>${exams.slice().sort((a,b)=>Number(b.id.endsWith('-v75'))-Number(a.id.endsWith('-v75'))).map(x=>`<div class="activity"><div class="split"><div><b>${e(x.title)}</b><p class="sub">${(S.examQuestionCounts&&S.examQuestionCounts[x.id]||0)} preguntas · ${e(x.status)} · ${assign.filter(a=>a.examId===x.id).length} asignaciones</p></div><button data-editexam28="${e(x.id)}">${x.status==='publicado'||x.templateId==='CN'?'Consultar':'Revisar y publicar'}</button></div><p class="sub">${e(x.source)}</p></div>`).join('')||'<p>No hay instrumentos todavía.</p>'}</div>`);$('copyMenti28').onclick=()=>copy26(MENTI_URL28);$('newExam28').onclick=()=>examEditor28('');$('app').querySelectorAll('[data-editexam28]').forEach(b=>b.onclick=()=>examEditor28(b.dataset.editexam28));}
function examEditor28(id){const ex=(S.exams||[]).find(x=>x.id===id)||{id:'',title:'',source:'',templateId:'AS',module:'0',status:'borrador'};let qs=(S.examQuestions||[]).filter(q=>q.examId===id).map(q=>({...q}));if(!qs.length)qs=[{}];const locked=ex.status==='publicado'||ex.templateId==='CN';dialog(ex.title||'Nuevo examen',`<form id="examEditor28"><div class="fields"><label>Nombre<input name="title" required value="${e(ex.title)}" ${locked?'readonly':''}></label><label>Programa<select name="templateId" id="examProgram28" ${locked?'disabled':''}>${MENTORI_CATALOG.programs.filter(c=>c.id!=='CN'||ex.templateId==='CN').map(c=>`<option value="${e(c.id)}" ${c.id===ex.templateId?'selected':''}>${e(c.id==='CS'?'CCETH · Norte y Sur':c.zone+' · '+c.area+' · '+c.position+' '+c.specialty)}</option>`).join('')}</select></label><label>Módulo<select id="examModule28" name="module" required ${locked?'disabled':''}></select></label></div><label>Fuente / revisión del instrumento<textarea name="source" required ${locked?'readonly':''}>${e(ex.source)}</textarea></label><p class="sub">Versión publicada queda inmutable. Captura el cuestionario íntegro; para instrumentos con imágenes u opción múltiple, conserva el borrador hasta implementar su formato exacto.</p><div id="examQuestions28"></div>${locked?'<p>Versión de consulta. Se conserva el historial de las evaluaciones. Verifica la fuente y ponderación provisional antes de uso formal.</p>':`<div class="toolbar"><button type="button" id="addQuestion28">Agregar pregunta</button><button type="button" id="equalPoints28">Proponer 1 punto por pregunta</button></div><label style="flex-direction:row;align-items:flex-start"><input type="checkbox" name="confirmed" style="width:auto"> Confirmo que comparé el instrumento completo con su fuente vigente, las claves y ponderaciones son correctas y no faltan imágenes ni opciones.</label><div class="toolbar"><button id="saveDraft28" value="draft" type="submit">Guardar borrador</button><button class="primary" id="publishExam28" value="publish" type="submit">Publicar examen</button></div>`}<p class="bad" id="examEditErr28" role="alert"></p></form>`);const form=$('examEditor28');const mods=(selected)=>{const c=MENTORI_CATALOG.programs.find(c=>c.id===$('examProgram28').value);$('examModule28').innerHTML=(!/^([0-9]+|final)$/.test(String(selected))?'<option value="" selected>Selecciona el módulo correcto (sin correspondencia confirmada)</option>':'')+c.topics.map((name,i)=>`<option value="${i}" ${String(i)===String(selected)?'selected':''}>${e(i?'Módulo '+i+' — '+name:name)}</option>`).join('')+(c.final||locked&&selected==='final'?`<option value="final" ${selected==='final'?'selected':''}>Examen final</option>`:'');};mods(ex.module);$('examProgram28').onchange=()=>mods('0');function readQs(){const f=new FormData(form);qs=qs.map((q,i)=>Object.fromEntries(['prompt','option1','option2','option3','option4','correct','points'].map(k=>[k,String(f.get(k+i)||'')])));};function draw(){const box=$('examQuestions28');box.innerHTML=qs.map((q,i)=>`<div class="activity"><div class="split"><b>Pregunta ${i+1}</b>${!locked&&qs.length>1?`<button type="button" data-removeq28="${i}">Eliminar</button>`:''}</div><label>Reactivo<textarea name="prompt${i}" required ${locked?'readonly':''}>${e(q.prompt||'')}</textarea></label>${[1,2,3,4].map(j=>`<label>Opción ${j}${j>2?' (opcional)':''}<textarea rows="2" name="option${j}${i}" ${j<3?'required':''} ${locked?'readonly':''}>${e(q['option'+j]||'')}</textarea></label>`).join('')}<div class="fields"><label>Respuesta correcta<select name="correct${i}" ${locked?'disabled':''}><option value="">Por confirmar</option>${[1,2,3,4].map(j=>`<option value="${j}" ${String(q.correct)===String(j)?'selected':''}>Opción ${j}</option>`).join('')}</select></label><label>Puntos<input name="points${i}" type="number" min="0.01" max="1000" step="any" value="${e(q.points||'')}" ${locked?'readonly':''}></label></div></div>`).join('');box.querySelectorAll('[data-removeq28]').forEach(b=>b.onclick=()=>{readQs();qs.splice(+b.dataset.removeq28,1);draw();});}draw();if(locked)return;$('addQuestion28').onclick=()=>{readQs();qs.push({});draw();};$('equalPoints28').onclick=()=>{readQs();qs.forEach(q=>q.points='1');draw();};form.onsubmit=async ev=>{ev.preventDefault();readQs();const f=new FormData(form),publish=ev.submitter&&ev.submitter.value==='publish';if(publish&&(!f.get('confirmed')||!qs.every(q=>q.correct&&Number(q.points)>0))){$('examEditErr28').textContent='Confirma todas las respuestas, puntos y revisión antes de publicar.';return;}const r=await action26('examSave',{id:ex.id,title:f.get('title'),source:f.get('source'),templateId:f.get('templateId'),module:f.get('module'),questions:qs,confirmed:!!f.get('confirmed'),publish:!!publish});if(r){$('dlg').close();examBank28();}};}
function examAssignUI28(personId,taskId){const p=S.people.find(x=>x.id===personId),t=p&&p.tasks.find(t=>t.id===taskId);if(!p||!t)return;const current=examAssignmentUI28(p,t);const matches=(S.exams||[]).filter(x=>x.status==='publicado'&&x.templateId!=='CN'&&compatibleUI75(p,x)&&x.module===examModuleUI28(t)&&(!['VN','VC'].includes(x.templateId)||x.module==='0'||/^LEG-A[C-J]$/.test(t.id)||norm(t.name)===norm('Módulo '+x.module+' — '+MENTORI_CATALOG.programs.find(c=>c.id===x.templateId).topics[+x.module])));const ready=goodDate(t.due)&&!t.referenceDate;dialog('Evaluación del mente',`<p>${e(p.name)} · Nómina: ${e(p.payroll||'Sin registro')} · ${e(t.name)}</p><p class="sub">${e(p.zone||'Zona sin confirmar')} · ${e(p.area||'Área sin confirmar')} · ${e(p.position)} · ${dateUI26(t.due)}</p>${current?`<p>Instrumento asignado: ${e(((S.exams||[]).find(x=>x.id===current.examId)||{}).title||current.examId)}</p>`:''}${!matches.length?'<p class="warn">No hay un instrumento publicado que coincida exactamente con la zona, área, puesto, especialidad y módulo. Revisa el expediente y el banco.</p>':''}${!ready?'<p class="warn">Confirma la fecha de evaluación antes de asignar.</p>':''}${matches.length&&ready&&!examLastUI28(p,t)?`<form id="examAssignForm28"><label>Instrumento<select name="examId">${matches.map(x=>`<option value="${e(x.id)}">${e(x.title)}</option>`).join('')}</select></label><label style="flex-direction:row"><input type="checkbox" name="confirmed" required style="width:auto"> Confirmo que corresponde al programa y no hay una evaluación anterior realizada sin registrar.</label><button class="primary">Asignar al portal</button></form>`:''}<div class="toolbar"><button id="examBack28">Volver al expediente</button><button id="examBankGo28">Banco de evaluaciones</button></div>`);$('examBack28').onclick=()=>openPerson(p.id);$('examBankGo28').onclick=()=>{$('dlg').close();navigate('Evaluaciones');};if($('examAssignForm28'))$('examAssignForm28').onsubmit=async ev=>{ev.preventDefault();const f=new FormData(ev.target);if(await action26('examAssign',{personId,taskId,examId:f.get('examId'),confirmed:!!f.get('confirmed')}))openPerson(p.id);};}
function examReleaseUI28(personId,taskId){const note=prompt('Registra la retroalimentación realizada al mente.');if(!note)return;action26('examFeedback',{personId,taskId,note}).then(r=>{if(r)openPerson(personId);});}
async function directSignatures28(){dialog('Firmas del mente — entrega directa','<p>Estos enlaces no forman parte de los mensajes de WhatsApp. Entrégalos personalmente y verifica la identidad antes de firmar.</p><div id="directSign28">Consultando…</div>');try{const r=await apiCall('portalQueue',{mode:'firmasMenti'});if(!r||!Array.isArray(r.groups))throw Error(r&&r.error||'Respuesta incompleta.');if(r.state&&r.state.revision>=S.revision){S=r.state;markLive30();}$('directSign28').innerHTML=r.groups.map((g,i)=>`<div class="activity"><b>${e(g.name)}</b><p>${g.items.map(x=>e(x.task)).join(' · ')}</p><button data-directsign28="${i}">Generar enlace de firma</button></div>`).join('')||'<p>No hay firmas de mentes pendientes.</p>';$('directSign28').querySelectorAll('[data-directsign28]').forEach(b=>b.onclick=async()=>{const g=r.groups[+b.dataset.directsign28];if(!confirm('¿Confirmas que entregarás el enlace únicamente a '+g.name+'?'))return;const x=await action26('portalGrant',{recipient:g.key,mode:'firmasMenti'});if(x)dialog('Enlace individual de firma',`<p>${e(g.name)}. Entrégalo directamente; no enviar por el centro de mensajes.</p><textarea id="signLink28" readonly>${e(x.url)}</textarea><button onclick="copy26(document.getElementById('signLink28').value)">Copiar enlace</button>`);});}catch(err){$('directSign28').textContent=err.message;}}
function mentorFeedbackPortal28(t){layout('Retroalimentación',e(t.name)+' · '+e(t.task),`<div class="card portalcard"><p>${e(t.notice||'')}</p><form id="mentorFeedback28"><label>Retroalimentación realizada<textarea name="note" required maxlength="1800" rows="5"></textarea></label><div class="toolbar"><button type="button" onclick="portalHome26()">Volver</button><button class="primary">Habilitar nuevo intento</button></div><p id="mentorFeedbackErr28" class="bad"></p></form></div>`);$('mentorFeedback28').onsubmit=async ev=>{ev.preventDefault();if(portalBusy26)return;portalBusy26=true;try{portalData26=await portalCall26('submit',{personId:t.personId,taskId:t.taskId,evidenceId:'',feedbackOnly:true,note:new FormData(ev.target).get('note')});portalHome26();}catch(err){if($('mentorFeedbackErr28'))$('mentorFeedbackErr28').textContent=err.message;}finally{portalBusy26=false;}};}

init = async function () {
    try {
        const route = document.body.getAttribute('data-mentori-route');
        if(route==='mentor'){if(!server)throw Error('Abre la implementación web de Mentoring.');await mentorStart70();window.mentoriBootDone();return;}
        if(route==='menti'){if(!server)throw Error('Abre la dirección de la implementación de Mentoring.');mentiLogin28();window.mentoriBootDone();return;}
        if (route === 'invalid') {
            $('identity').textContent = 'Mentoring ECO';
            layout('Enlace inválido', 'Solicita el enlace correspondiente a Desarrollo de Talento.', '');
            window.mentoriBootDone();
            return;
        }
        if (route && route.indexOf('portal:') === 0) {
            const token = route.slice(7);
            if (!server || !/^[a-f0-9]{64}$/i.test(token))
                throw Error('El acceso al portal no está disponible. Solicita un nuevo enlace.');
            document.body.removeAttribute('data-mentori-route');
            await portalLogin26(token);
            window.mentoriBootDone();
            return;
        }
        if (route === '__MENTORI_ROUTE__' && !server) {
            const raw = localStorage.getItem('mentori.v02');
            if (raw)
                S = JSON.parse(raw);
            $('identity').textContent = 'Vista local · sin correo automático';
            render();
            window.mentoriBootDone();
            return;
        }
        if (!route || !/^admin:[a-f0-9]{64}$/.test(route))
            throw Error('No coincide la versión de Code.gs e Index.html. Actualiza los dos archivos y la implementación.');
        if (!server)
            throw Error('No se pudo establecer la conexión con Google Apps Script. Abre la URL de la implementación.');
        adminToken42=route.slice(6);
        document.body.setAttribute('data-mentori-route','admin');
        await adminLoad42();
    }
    catch (err) {
        window.mentoriBootFail((err && err.message) || String(err));
    }
};

// V0.3.0 — snapshot read-only, live individual queries.
let snapshotMeta30=null,viewLive30=false,detailSeq30=0;
async function decode30(b64,encoding,chars){const binary=atob(b64),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);let decoded=bytes;if(encoding==='gzip'){if(typeof DecompressionStream!=='function')throw Error('Compresión no compatible. Recarga Mentoring.');const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));decoded=new Uint8Array(await new Response(stream).arrayBuffer());}const json=new TextDecoder('utf-8',{fatal:true}).decode(decoded);if(json.length!==chars)throw Error('La respuesta perdió caracteres durante la transmisión.');return JSON.parse(json);}
function showSnapshot30(){const el=$('snapBar30');if(!el)return;el.hidden=!(server&&admin&&document.body.getAttribute('data-mentori-route')==='admin');if(el.hidden)return;const m=snapshotMeta30||{};const fmt=v=>{try{return new Intl.DateTimeFormat('es-MX',{timeZone:'America/Mexico_City',dateStyle:'short',timeStyle:'short'}).format(new Date(v));}catch(err){return '—';}};$('snapLabel30').textContent=(m.mode==='live'?'Consulta directa':'Copia de consulta')+' · '+fmt(m.at)+(viewLive30?' · vista actualizada en esta sesión':'');$('snapSchedule30').textContent=m.schedule?'Índices: revisión cada 30 minutos. CUBO: consulta directa por nómina.':(m.scheduleNote||'Activa los índices desde la cuenta propietaria.');$('snapWarn30').textContent=m.warning||'';$('snapRefresh30').onclick=refreshUI30;}
function markLive30(){viewLive30=true;showSnapshot30();}
async function refreshUI30(){if(busy)return;busy=true;const btn=$('snapRefresh30');btn.disabled=true;btn.textContent='Actualizando…';try{const r=await apiCall('refreshSnapshot30');if(!r||!r.state||r.admin!==true)throw Error('No se recibió una base válida.');if(r.state.revision<S.revision)throw Error('No se pudo actualizar la copia. Se conserva la información de esta sesión. '+(r.snapshot30&&r.snapshot30.warning||''));S=r.state;snapshotMeta30=r.snapshot30;viewLive30=false;++detailSeq30;render();if(r.snapshot30&&r.snapshot30.warning)notice(r.snapshot30.warning,true);else notice('Información actualizada.');}catch(err){notice(err.message,true);}finally{busy=false;btn.disabled=false;btn.textContent='Actualizar';showSnapshot30();}}
const renderBase30=render;render=function(){renderBase30();showSnapshot30();};
const navBase30=navigate;navigate=function(p){++detailSeq30;navBase30(p);};
async function personLive30(id,show){if(!server)return show(S.people.find(x=>x.id===id));const seq=++detailSeq30;const pageAt=page;dialog('Consultando expediente','<p class="muted">Recuperando información vigente…</p>');try{const r=await apiCall('personDetail30',{id});if(seq!==detailSeq30||page!==pageAt||!$('dlg').open)return;if(r.revision<S.revision)throw Error('La información cambió. Abre nuevamente el expediente.');if(r.state){S=r.state;markLive30();}if(!r.person||r.person.id!==id)throw Error('Expediente no disponible.');const i=S.people.findIndex(p=>p.id===id);if(i<0)throw Error('Expediente ya no disponible');S.people[i]=r.person;const ids=new Set((S.evidences||[]).filter(x=>x.personId===id).map(x=>x.id));S.evidences=(S.evidences||[]).filter(x=>x.personId!==id).concat(r.evidences||[]);for(const k of ['responses','signatures'])S[k]=(S[k]||[]).filter(x=>!ids.has(x.evidenceId)).concat(r[k]||[]);safeAlerts61_();show(r.person);}catch(err){if(seq===detailSeq30&&page===pageAt&&$('dlg').open)dialog('No se pudo consultar',`<p class="bad">${e(err.message)}</p>`);}}
const openPersonBase30=openPerson;openPerson=function(id){return personLive30(id,()=>openPersonBase30(id));};
const openActivityBase30=openActivity27;openActivity27=function(p,t){return personLive30(p.id,live=>{const task=live.tasks.find(x=>x.id===t.id);if(task)openActivityBase30(live,task);else dialog('Actividad no disponible','<p>La actividad cambió. Actualiza el tablero.</p>');});};
const openProcessBase30=openProcess27;openProcess27=function(p,n){return personLive30(p.id,live=>openProcessBase30(live,n));};
// Fetch questions only when opening one exam, preserving administrative review and edit features.
const examEditorBase30=examEditor28;examEditor28=async function(id){if(!id||!server)return examEditorBase30(id);const seq=++detailSeq30,pg=page;dialog('Consultando examen','<p class="muted">Recuperando cuestionario vigente…</p>');try{const r=await apiCall('examDetail30',{id});if(seq!==detailSeq30||page!==pg||!$('dlg').open)return;if(r.revision<S.revision)throw Error('La información cambió. Abre nuevamente el examen.');if(r.state){S=r.state;markLive30();}if(!r.exam||!Array.isArray(r.questions))throw Error('Cuestionario no disponible');S.examQuestions=r.questions;examEditorBase30(id);}catch(err){if(seq===detailSeq30&&page===pg&&$('dlg').open)dialog('No se pudo consultar',`<p class="bad">${e(err.message)}</p>`);}};


// Administración V0.4.2: token del enlace, exclusivamente en memoria.
let adminToken42='';
function adminReset42(msg){adminToken42='';S=blank();admin=false;user='';++detailSeq30;const d=$('dlg');if(d&&d.open)d.close();if(d)d.innerHTML='';$('nav').innerHTML='';$('snapBar30').hidden=true;$('notice').textContent='';$('identity').textContent='Acceso administrativo';window.mentoriBootDone();layout('Enlace administrativo inválido',msg||'Solicita el enlace vigente a Desarrollo de Talento.','');}
async function adminLoad42(){const expected=adminToken42;
        const r = await apiCall('get');
        if (!adminToken42 || adminToken42!==expected) return;
        if (!r || !r.state || !Array.isArray(r.state.people) || !Array.isArray(r.state.mentors) || !Array.isArray(r.state.programs))
            throw Error(r && r.error ? r.error : 'El servidor respondió sin los catálogos de expedientes, mentores o programas. Operación: get.');
        if (r.admin !== true)
            throw Error('El enlace no tiene autorización administrativa.');
        S = r.state;
        user = r.user;
        admin = r.admin;
        snapshotMeta30=r.snapshot30||null;
        page = 'Inicio';
        $('identity').textContent = user || 'Administrador';
        render();
        window.mentoriBootDone();
        if (!S.people.length)
            notice('La base conectada está vacía. Verifica que sea el Google Sheets de Mentoring ya importado antes de realizar cambios.', true);
}

// Nexo V0.5.1: panel exclusivo de administración. No se incluye credencial de API.
let nexo54Summary='',nexo54Consumed=0;
let nexo50Key='',nexo50AutoTried=false,nexo50Ready=false,nexo50Messages=[],nexo50Proposal=null,nexo50Busy=false,nexo50Info='',nexo50Draft='';
function nexo50Rpc(method,args){return new Promise((resolve,reject)=>{if(!server||!admin||!adminToken42)return reject(Error('Acceso administrativo requerido.'));const runner=google.script.run.withSuccessHandler(resolve).withFailureHandler(err=>reject(Error((err&&err.message)||'Error de conexión.')));if(method==='status')runner.nexoAdminStatus(adminToken42,nexo50Key);else if(method==='ask')runner.nexoAdminAsk(adminToken42,nexo50Key,args[0],args[1],args[2],args[3]);else if(method==='approve')runner.nexoAdminApprove(adminToken42,nexo50Key,args[0]);else if(method==='reject')runner.nexoAdminReject(adminToken42,nexo50Key,args[0]);else reject(Error('Operación desconocida.'));});}
function nexo50Error(err){const msg=err.message||String(err);if(msg.includes('NEXO_AUTH:')){nexo50Ready=false;nexo50Key='';nexo50Proposal=null;}nexo50Info=msg;}
// V0.5.2: Nexo flotante; el panel no reemplaza la pantalla administrativa.
let nexo52Open=false;
const nexo52Gif='https://raw.githubusercontent.com/arqlal-byte/culturaECO/main/Robot%20ECO%20saludando%20animado.gif';
function nexo52Allowed(){return !!(server&&admin&&adminToken42&&document.body.getAttribute('data-mentori-route')==='admin');}
function nexo52Mount(){
  if($('nexo52Launcher'))return;
  const host=document.createElement('div');host.id='nexo52Host';host.hidden=true;
  host.innerHTML=`<button type="button" id="nexo52Launcher" class="nexo52launcher" aria-label="Abrir Nexo" aria-expanded="false" aria-controls="nexo52Drawer" title="Abrir Nexo"><img src="${nexo52Gif}" alt="" draggable="false"><span>NEXO</span></button><div id="nexo52Shade" class="nexo52shade" hidden></div><aside id="nexo52Drawer" class="nexo52drawer" role="dialog" aria-label="Nexo, asistente administrativo" hidden><div class="nexo52header"><img src="${nexo52Gif}" alt=""><div><strong>NEXO</strong><small>Mentoring · Administración</small></div><button id="nexo52Close" type="button" aria-label="Cerrar Nexo" title="Cerrar">×</button></div><div id="nexo52Content" class="nexo52content"></div></aside>`;
  document.body.appendChild(host);
  $('nexo52Launcher').onclick=nexo52Show;
  $('nexo52Close').onclick=nexo52Hide;
  $('nexo52Shade').onclick=nexo52Hide;
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&nexo52Open){ev.preventDefault();nexo52Hide();}});
}
function nexo52Show(){if(!nexo52Allowed())return;nexo52Mount();nexo52Open=true;$('nexo52Shade').hidden=false;$('nexo52Drawer').hidden=false;$('nexo52Launcher').hidden=true;$('nexo52Launcher').setAttribute('aria-expanded','true');nexo50Panel();$('nexo52Close').focus();}
function nexo52Hide(){nexo52Open=false;if(!$('nexo52Launcher'))return;$('nexo52Shade').hidden=true;$('nexo52Drawer').hidden=true;$('nexo52Launcher').hidden=false;$('nexo52Launcher').setAttribute('aria-expanded','false');if(nexo52Allowed())$('nexo52Launcher').focus();}
function nexo52Sync(){if(!nexo52Allowed()){if($('nexo52Host')){nexo52Hide();$('nexo52Host').hidden=true;}return;}nexo52Mount();$('nexo52Host').hidden=false;}
function nexo50Update(){if(nexo52Open&&nexo52Allowed())nexo50Panel();}
function nexo50Panel(){
  const disabled=nexo50Busy?'disabled':'';
  $('nexo52Content').innerHTML=`<section class="nexo50"><p id="nexo50Info" class="sub" role="status" ${nexo50Info?'':'hidden'}></p><div id="nexo50Gate" ${nexo50Ready?'hidden':''}><button class="primary fullbtn" id="nexo50Connect" ${disabled}>${nexo50Busy?'Verificando…':'Conectar Nexo'}</button></div><section id="nexo50Chat" ${nexo50Ready?'':'hidden'}><div class="nexo50messages" id="nexo50Messages" aria-live="polite"></div><div id="nexo50Review"></div><label>Instrucción<textarea rows="3" id="nexo50Text" placeholder="Revisa la nómina 9829 o identifica mentes sin mentor…" ${nexo50Busy||nexo50Proposal?'disabled':''}></textarea></label><div class="toolbar"><button class="primary" id="nexo50Send" ${nexo50Busy||nexo50Proposal?'disabled':''}>${nexo50Busy?'Procesando…':'Enviar'}</button><button id="nexo50Mic" ${nexo50Busy||nexo50Proposal?'disabled':''}>Dictar</button><button id="nexo50Clear" ${nexo50Busy||nexo50Proposal?'disabled':''}>Nueva conversación</button></div></section></section>`;
  $('nexo50Info').textContent=nexo50Info;$('nexo50Info').hidden=!nexo50Info;
  $('nexo50Text').value=nexo50Draft;
  const box=$('nexo50Messages');if(!nexo50Messages.length){const p=document.createElement('p');p.className='muted';p.textContent='Escribe una consulta para Nexo.';box.appendChild(p);}for(const m of nexo50Messages){const d=document.createElement('div');d.className='nexo50msg '+(m.role==='user'?'nexo50user':'');const b=document.createElement('b');b.textContent=m.role==='user'?'Tú':'Nexo';const p=document.createElement('p');p.textContent=m.content;d.append(b,p);box.appendChild(d);}box.scrollTop=box.scrollHeight;
  if(nexo50Proposal){const p=nexo50Proposal,r=$('nexo50Review');r.className='nexo50review';const h=document.createElement('h3');h.textContent='Propuesta pendiente · '+p.action;const why=document.createElement('p');why.textContent=p.reason;const pre=document.createElement('pre');pre.textContent=JSON.stringify({operacion:p.action,argumentos:p.arguments,registros_afectados:p.diff},null,2);const d=document.createElement('details');d.open=true;const sum=document.createElement('summary');sum.textContent='Ver detalle exacto de los cambios';d.append(sum,pre);const warn=document.createElement('p');warn.textContent='Autoriza únicamente estos cambios. Si la base cambió, Nexo rechazará la operación.';const buttons=document.createElement('div');buttons.className='toolbar';const approve=document.createElement('button');approve.className='primary';approve.textContent='Autorizar este cambio';approve.disabled=nexo50Busy;approve.onclick=()=>nexo50Decide(true);const reject=document.createElement('button');reject.textContent='Rechazar';reject.disabled=nexo50Busy;reject.onclick=()=>nexo50Decide(false);buttons.append(approve,reject);r.append(h,why,d,warn,buttons);}
  $('nexo50Connect').onclick=async()=>{if(nexo50Busy)return;nexo50Busy=true;nexo50Info='';nexo50Update();try{const r=await nexo50Rpc('status',[]);nexo50Ready=!!r.configured;nexo50Info=!r.configured?'Falta configurar la clave de API de OpenAI.':r.drive?'':'No se pudo leer la carpeta de conocimiento de Drive; Nexo usará el manual integrado cuando sea necesario.';}catch(err){nexo50Error(err);}finally{nexo50Busy=false;nexo50Update();}};
  if(!nexo50Ready&&!nexo50Busy&&!nexo50AutoTried){nexo50AutoTried=true;Promise.resolve().then(()=>{if(nexo52Open&&nexo52Allowed()&&!nexo50Ready&&!nexo50Busy&&$('nexo50Connect'))$('nexo50Connect').click();else if(!nexo50Ready&&!nexo50Busy)nexo50AutoTried=false;});}
  $('nexo50Text').oninput=()=>nexo50Draft=$('nexo50Text').value;
  $('nexo50Send').onclick=nexo50Send;
  $('nexo50Text').onkeydown=ev=>{if(ev.key==='Enter'&&(ev.ctrlKey||ev.metaKey)){ev.preventDefault();nexo50Send();}};
  $('nexo50Clear').onclick=()=>{nexo54Summary='';nexo54Consumed=0;nexo50Messages=[];nexo50Draft='';nexo50Info='';nexo50Update();};
  const speech=window.SpeechRecognition||window.webkitSpeechRecognition;$('nexo50Mic').disabled=!speech||nexo50Busy||!!nexo50Proposal;if(speech)$('nexo50Mic').onclick=()=>{try{const r=new speech();r.lang='es-MX';r.interimResults=false;r.onresult=ev=>{nexo50Draft=(nexo50Draft+' '+ev.results[0][0].transcript).trim();nexo50Update();};r.onerror=()=>{nexo50Info='No se pudo dictar; escribe la instrucción.';nexo50Update();};r.start();}catch(err){nexo50Info='El navegador no permite dictar aquí.';nexo50Update();}};
}
async function nexo50Send(){if(nexo50Busy||nexo50Proposal||!nexo50Ready)return;const message=nexo50Draft.trim();if(!message)return;const publicHistory=nexo50Messages.filter(x=>!x.private),prior=publicHistory.slice(-20),older=publicHistory.slice(nexo54Consumed,Math.max(0,publicHistory.length-20)).slice(0,8);nexo50Messages.push({role:'user',content:message});nexo50Draft='';nexo50Busy=true;nexo50Info='';nexo50Update();try{const r=await nexo50Rpc('ask',[message,prior,page,{summary:nexo54Summary,older}]);if(r.memory){nexo54Summary=r.memory.summary||'';nexo54Consumed+=Math.min(older.length,Math.max(0,Number(r.memory.consumed)||0));if(r.memory.warning)nexo50Info=r.memory.warning;}nexo50Messages.push({role:'assistant',content:r.text||'Sin respuesta.'});nexo50Proposal=r.proposal||null;}catch(err){nexo50Error(err);}finally{nexo50Busy=false;nexo50Update();}}
async function nexo50Decide(approved){if(nexo50Busy||!nexo50Proposal)return;const p=nexo50Proposal;nexo50Busy=true;nexo50Info='';nexo50Update();try{const r=await nexo50Rpc(approved?'approve':'reject',[p.id]);nexo50Proposal=null;nexo50Messages.push({role:'assistant',content:approved?'Operación '+p.action+': '+r.text+'\nActualiza el tablero administrativo para ver los cambios.':'Propuesta '+p.action+' rechazada. No se modificaron registros.'});if(approved&&r.result)nexo50Messages.push({role:'assistant',private:true,content:'Resultado privado (no se envía a la IA):\n'+JSON.stringify(r.result,null,2)});}catch(err){nexo50Error(err);nexo50Proposal=null;nexo50Messages.push({role:'assistant',content:'No se confirmó la ejecución. Verifica el expediente antes de volver a solicitar el cambio.'});}finally{nexo50Busy=false;nexo50Update();}}
const nexo50OriginalRender=render;render=function(){nexo50OriginalRender();nexo52Sync();};
const nexo52OriginalReset=adminReset42;adminReset42=function(msg){nexo52OriginalReset(msg);nexo52Sync();nexo50Ready=false;nexo50AutoTried=false;nexo54Summary='';nexo54Consumed=0;nexo50Messages=[];nexo50Proposal=null;nexo50Draft='';nexo50Info='';};


const originalDashboard57=dashboard26;dashboard26=function(){originalDashboard57();const people=S.people.filter(followUI26),assigned=people.filter(p=>p.practiceId&&(S.mentors||[]).some(m=>m.id===p.practiceId&&m.active)),pending=people.filter(p=>!p.practiceId&&!p.practice),proposals=pending.filter(p=>S.config?.['mentorPractica57:'+p.id]?.proposal);$('app').insertAdjacentHTML('afterbegin',`<div class="card"><div class="split"><div><b>Mentores de práctica</b><p>${assigned.length} de ${people.length} vinculados · ${pending.length} pendientes · ${proposals.length} propuestas del mente</p></div><button onclick="navigate('Comunicaciones')">Preparar recordatorios</button></div><details><summary>Ver propuestas y conciliaciones</summary>${people.filter(p=>S.config?.['mentorPractica57:'+p.id]?.proposal).map(p=>{const r=S.config['mentorPractica57:'+p.id];return `<div class="activity"><b>${e(p.name)} · ${e(p.payroll)}</b><p>Propuesta: ${e(r.proposal)} · Asignación actual: ${e(p.practice||'Pendiente')} · ${e(!p.practice?'Pendiente de validación':norm(r.proposal)===norm(p.practice)||r.confirmed?.mentorId===p.practiceId&&r.status==='coincide'?'Coincide':'Revisar discrepancia')}</p></div>`}).join('')||'<p class="muted">Sin propuestas registradas.</p>'}</details></div>`);};
// V0.5.9 — asignaciones RH. Catálogo académico separado del puesto contractual.
function rhArea59_(v){const a=norm(v);if(/CCETH|COCA COLA EN TU HOGAR|VENTAS CIEL/.test(a))return 'CCETH';if(a==='CC'||/VENTAS COCA|VENTAS ZONA/.test(a))return 'VENTAS COCA';if(/PRODUCCION/.test(a))return 'PRODUCCION';if(/REFRIGERACION/.test(a))return 'REFRIGERACION';if(/SERVICIOS GENERALE|MANTENIMIENTO Y SERVICIOS/.test(a))return 'SERVICIOS GENERALES';if(/ALMACEN|OPERACION Y LOGISTICA|APYE/.test(a))return 'ALMACEN';return a;}
function rhRecord59_(s,p){return (s.config||{})['asignacionRH59:'+p.id]||{};}
function rhCourse59_(s,p){const rec=rhRecord59_(s,p);if(rec.templateId){const c=MENTORI_CATALOG.programs.find(c=>c.id===rec.templateId);return c&&zoneKey(c.zone)===zoneKey(p.zone)?c:null;}const pg=(s.programs||[]).find(x=>x.id===p.program);const profile=(s.config||{})['cuboPerfil55:'+p.id]?.curriculum||p;const exact=MENTORI_CATALOG.programs.filter(c=>zoneKey(c.zone)===zoneKey(profile.zone)&&norm(c.area)===norm(profile.area)&&norm(c.position)===norm(profile.position)&&norm(c.specialty)===norm(profile.specialty));if(exact.length===1)return exact[0];if(pg?.institutional&&pg.templateId){const c=MENTORI_CATALOG.programs.find(c=>c.id===pg.templateId);if(c&&zoneKey(c.zone)===zoneKey(p.zone))return c;}return null;}
function rhPersonArea59_(s,p){const c=rhCourse59_(s,p);if(c)return rhArea59_(c.area);const rec=rhRecord59_(s,p);if(rec.area)return rhArea59_(rec.area);if(/REFRIGERACION/.test(norm(p.position)))return 'REFRIGERACION';if(/MONTACARG|RESTERO|CHECADOR DE ENVASE/.test(norm(p.position)))return 'ALMACEN';return rhArea59_(p.area||p.legacyArea||p.legacyDepartment);}
function rhAreas59_(s,p){const z=zoneKey(p.zone);if(!['NORTE','SUR'].includes(z))return [];const a=new Set(MENTORI_CATALOG.programs.filter(c=>zoneKey(c.zone)===z).map(c=>rhArea59_(c.area)));for(const m of s.mentors||[])if(m.active&&zoneKey(m.zone)===z&&rhArea59_(m.area))a.add(rhArea59_(m.area));const current=rhPersonArea59_(s,p);if(current)a.add(current);return [...a].sort();}
function rhCourses59_(p,area){return MENTORI_CATALOG.programs.filter(c=>zoneKey(c.zone)===zoneKey(p.zone)&&rhArea59_(c.area)===rhArea59_(area));}
function rhMentors59_(s,p,area,role){const z=zoneKey(p.zone),a=rhArea59_(area);if(!a||!['NORTE','SUR'].includes(z))return [];return (s.mentors||[]).filter(m=>m.active&&zoneKey(m.zone)===z&&rhArea59_(m.area)===a&&!(role==='theory'&&['PRACTICA','PRACTICO','MENTOR DE PRACTICA'].includes(norm(m.role)))&&!(role==='practice'&&['TEORIA','TEORICO','MENTOR DE TEORIA'].includes(norm(m.role)))).slice().sort((a,b)=>a.name.localeCompare(b.name));}
function rhMentorId59_(s,p,role){const id=str(p[role+'Id']);if(id)return id;const m=(s.mentors||[]).filter(m=>m.active&&str(p[role])&&norm(m.name)===norm(p[role]));return m.length===1?m[0].id:'';}

function rhGeneral59_(s,p,area){const known={'AYUDANTE SUPLENTE':'VENTAS COCA','RESTERO':'ALMACEN','VENDEDOR SUPLENTE B':'CCETH','OPERARIO DE PRODUCCION':'PRODUCCION','REFRIGERACION':'REFRIGERACION','SERVICIOS GENERALES':'SERVICIOS GENERALES'};return (s.programs||[]).filter(g=>!g.institutional&&(!g.zone||zoneKey(g.zone)===zoneKey(p.zone))&&rhArea59_(g.area||known[norm(g.name)])===rhArea59_(area));}
function rhChoice59_(s,p){const course=rhCourse59_(s,p);if(course)return course.id;const g=rhGeneral59_(s,p,rhPersonArea59_(s,p)).find(x=>x.id===p.program);return g?'GEN:'+g.id:'';}
function rhCourseTitle59_(c){return c.area+' · '+c.position+(c.specialty?' · '+c.specialty:'');}

// V0.5.9 — panel administrativo; conserva los valores actuales hasta pulsar Guardar.
let rhFilters59={zone:'',area:'',status:'pending',scope:'all',search:''};
function rhOpts59_(items,current,empty){return `<option value="">${e(empty)}</option>`+items.map(x=>`<option value="${e(x.id)}" ${x.id===current?'selected':''}>${e(x.name)}</option>`).join('');}
function rhLabelArea59_(a){return ({ALMACEN:'Almacén',PRODUCCION:'Producción',CCETH:'CCETH','VENTAS COCA':'Ventas Coca-Cola',REFRIGERACION:'Refrigeración','SERVICIOS GENERALES':'Servicios Generales'})[a]||a;}
function rhScope59_(p){return rhActive61_(p)&&(rhFilters59.scope==='all'||followUI26(p));}
function rhCurrentMentor59_(p,role){const id=rhMentorId59_(S,p,role),m=(S.mentors||[]).find(x=>x.id===id);return {id,name:m?.name||p[role]||'',linked:!!(str(p[role+'Id'])&&id&&m?.active)};}
function rhIsComplete59_(p){return !!rhCourse59_(S,p)&&!rhRecord59_(S,p).academicPending&&rhCurrentMentor59_(p,'theory').linked&&rhCurrentMentor59_(p,'practice').linked;}
function rhPanel59(){
 if(!admin)return;
 const all=S.people.filter(rhScope59_),zs=[...new Set(all.map(p=>zoneKey(p.zone)).filter(Boolean))].sort(),areas=[...new Set(all.filter(p=>!rhFilters59.zone||zoneKey(p.zone)===rhFilters59.zone).map(p=>rhPersonArea59_(S,p)).filter(Boolean))].sort();
 if(rhFilters59.area&&!areas.includes(rhFilters59.area))rhFilters59.area='';
 layout('Asignaciones RH','Selecciona el área formativa, curso y mentores desde la lista de mentes. No modifica el puesto contractual, los resultados o las comunicaciones.',`<div class="grid metricgrid">${metric('Mentes',all.length)}${metric('Asignaciones completas',all.filter(rhIsComplete59_).length)}${metric('Por completar',all.filter(p=>!rhIsComplete59_(p)).length)}</div><div class="card"><div class="toolbar filters27"><label>Alcance<select id="rhScope59"><option value="follow">En seguimiento</option><option value="all">Todos los activos sin cierre</option></select></label><label>Zona<select id="rhZone59">${rhOpts59_(zs.map(id=>({id,name:id})),rhFilters59.zone,'Todas')}</select></label><label>Área formativa<select id="rhArea59">${rhOpts59_(areas.map(id=>({id,name:rhLabelArea59_(id)})),rhFilters59.area,'Todas')}</select></label><label>Estado<select id="rhStatus59"><option value="pending">Pendientes</option><option value="all">Todos</option><option value="complete">Completos</option></select></label><label>Buscar<input id="rhSearch59" placeholder="Nómina, nombre o puesto" value="${e(rhFilters59.search)}"></label></div><p class="sub">Los cursos específicos provienen del índice institucional. Los programas generales son registros existentes, no generan cronogramas. Guarda cada fila. Si no encuentras al mentor, incorpóralo primero al catálogo. Los conflictos de evaluación requieren conciliación.</p><div class="toolbar"><button onclick="navigate('Mentores')">Catálogo de mentores</button></div><div id="rhRows59" class="scroll"></div></div>`);
 for(const [id,k] of [['rhScope59','scope'],['rhZone59','zone'],['rhArea59','area'],['rhStatus59','status']]){const el=$(id);el.value=rhFilters59[k];el.onchange=()=>{rhFilters59[k]=el.value;rhPanel59();};}
 $('rhSearch59').oninput=ev=>{rhFilters59.search=ev.target.value;rhRows59();};rhRows59();
}
function rhRows59(){const q=norm(rhFilters59.search),rows=S.people.filter(rhScope59_).filter(p=>(!rhFilters59.zone||zoneKey(p.zone)===rhFilters59.zone)&&(!rhFilters59.area||rhPersonArea59_(S,p)===rhFilters59.area)&&(rhFilters59.status==='all'||(rhFilters59.status==='complete')===rhIsComplete59_(p))&&(!q||norm([p.payroll,p.name,p.position,p.location].join(' ')).includes(q))).sort((a,b)=>Number(rhIsComplete59_(a))-Number(rhIsComplete59_(b))||a.name.localeCompare(b.name));
 $('rhRows59').innerHTML=`<table class="rhTable59"><thead><tr><th>Mente / nómina</th><th>Área formativa</th><th>Curso</th><th>Mentor teórico</th><th>Mentor práctico</th><th></th></tr></thead><tbody>${rows.map(p=>`<tr data-rh59="${e(p.id)}"><td><b>${e(p.name)}</b><div class="sub">Nómina ${e(p.payroll)} · ${e(p.zone)}</div><div class="sub">${e(p.position)} · ${e(p.location)}</div></td><td><select data-area aria-label="Área formativa"></select></td><td><select data-course aria-label="Curso"></select><div class="sub" data-legacy></div></td><td><select data-theory aria-label="Mentor teórico"></select></td><td><select data-practice aria-label="Mentor práctico"></select></td><td><span class="tag ${rhIsComplete59_(p)?'good':'warn'}">${rhIsComplete59_(p)?'Completo':'Pendiente'}</span><button class="primary" data-save disabled>Guardar</button><div class="sub" data-info></div></td></tr>`).join('')}</tbody></table>${rows.length?'':'<p class="muted">No hay expedientes para estos filtros.</p>'}`;
 $('rhRows59').querySelectorAll('[data-rh59]').forEach(row=>rhBindRow59(row,S.people.find(p=>p.id===row.dataset.rh59)));
}
function rhBindRow59(row,p){const sel=k=>row.querySelector('[data-'+k+']'),a=sel('area'),c=sel('course'),t=sel('theory'),pr=sel('practice'),b=sel('save'),info=sel('info');const oldCourse=rhCourse59_(S,p),oldChoice=rhChoice59_(S,p),oldArea=rhPersonArea59_(S,p),oldT=rhCurrentMentor59_(p,'theory'),oldP=rhCurrentMentor59_(p,'practice');const areas=rhAreas59_(S,p);a.innerHTML=rhOpts59_(areas.map(id=>({id,name:rhLabelArea59_(id)})),oldArea,'Seleccionar área');a.value=areas.includes(oldArea)?oldArea:'';
 const legacy=(S.programs||[]).find(x=>x.id===p.program);sel('legacy').textContent=[legacy?'Programa registrado: '+legacy.name:'Sin programa registrado',rhRecord59_(S,p).academicPending?'Curso elegido · pendiente de conciliación académica':!oldCourse?'Sin curso específico confirmado':''].filter(Boolean).join(' · ');
 function mentors(select,role,current,old){const options=rhMentors59_(S,p,a.value,role).map(m=>({id:m.id,name:m.name}));if(old.id&&!options.some(x=>x.id===old.id))options.unshift({id:old.id,name:old.name+' · Actual (revisar)'});if(old.name&&!old.id)options.unshift({id:'historico',name:old.name+' · Histórico'});select.innerHTML=rhOpts59_(options,current,old.name?'Conservar asignación actual':'Por asignar');select.value=options.some(x=>x.id===current)?current:'';}
 function fill(cv,tv,pv){const courses=rhCourses59_(p,a.value).map(x=>({id:x.id,name:rhCourseTitle59_(x)}));if(!oldCourse)courses.push(...rhGeneral59_(S,p,a.value).filter(g=>!p.program||p.program===g.id).map(g=>({id:'GEN:'+g.id,name:'Programa general · '+g.name})));c.innerHTML=rhOpts59_(courses,cv,'Por asignar');c.value=courses.some(x=>x.id===cv)?cv:'';mentors(t,'theory',tv,oldT);mentors(pr,'practice',pv,oldP);}
 const initT=oldT.id||(oldT.name?'historico':''),initP=oldP.id||(oldP.name?'historico':'');fill(oldChoice,initT,initP);
 function dirty(){const changed=a.value!==oldArea||c.value!==oldChoice||t.value!==initT||pr.value!==initP||(!p.theoryId&&t.value&&t.value!=='historico')||(!p.practiceId&&pr.value&&pr.value!=='historico');b.disabled=!changed||!a.value||busy||(!!oldCourse&&!c.value);info.textContent=oldCourse&&!c.value?'El curso actual no se elimina aquí.':'';}
 a.onchange=()=>{fill(c.value,t.value,pr.value);dirty();};c.onchange=()=>{const keepT=t.value,keepP=pr.value;mentors(t,'theory',keepT,oldT);mentors(pr,'practice',keepP,oldP);dirty();};t.onchange=pr.onchange=dirty;dirty();
 b.onclick=async()=>{if(busy)return;const data={id:p.id,area:a.value,templateId:c.value};if(t.value&&t.value!=='historico'&&(t.value!==initT||!p.theoryId&&rhMentors59_(S,p,a.value,'theory').some(m=>m.id===t.value)))data.theoryId=t.value;if(pr.value&&pr.value!=='historico'&&(pr.value!==initP||!p.practiceId&&rhMentors59_(S,p,a.value,'practice').some(m=>m.id===pr.value)))data.practiceId=pr.value;if(!confirm('¿Guardar la asignación de '+p.name+'? No se modifican calificaciones ni se envían mensajes.'))return;b.disabled=true;const result=await action26('rhAssignment59',data);if(result){rhPanel59();notice('Asignación guardada.');}else dirty();};
}

// V0.6.0 — matriz de actividades reales: una fila por mente, una columna por actividad.
const matrixDraft60=new Map();let matrixRevision60=null,matrixFilter60={zone:'',course:'',search:''},matrixScroll60=new Map();
const matrixKey60=(p,t)=>JSON.stringify([p.id,t.id]);
const matrixColKey60=t=>JSON.stringify([t.id,t.kind,t.role,norm(t.name)]);
function matrixCourse60(p){const c=rhCourse59_(S,p),pg=(S.programs||[]).find(x=>x.id===p.program),z=zoneKey(p.zone)||'POR CONFIRMAR';const label=c?rhCourseTitle59_(c)+(rhRecord59_(S,p).academicPending?' · Por conciliar':''):pg?'Programa general · '+pg.name:'Sin curso asignado · '+rhLabelArea59_(rhPersonArea59_(S,p)||'Por confirmar')+' · '+(p.position||'Sin puesto');return {key:JSON.stringify([z,c?'catalogo:'+c.id:pg?'programa:'+pg.id:label]),label:z+' · '+label};}
function matrixOrder60(p,t){const start=p.groupEntry||p.start;if(goodDate(start)&&goodDate(t.due)){const d=ageAt27(p,t.due);if(d!==null)return d;}if(Number(t.dueDay)>0)return Number(t.dueDay);if(Number(t.fixedDay)>0)return Number(t.fixedDay);if(Number(t.week)>0)return Number(t.week)*7;return null;}
function matrixGroups60(list){const groups=new Map();for(const p of list){const c=matrixCourse60(p);if(!groups.has(c.key))groups.set(c.key,{...c,rows:[],cols:new Map()});const g=groups.get(c.key);g.rows.push(p);for(const t of p.tasks||[]){const key=matrixColKey60(t);if(!g.cols.has(key))g.cols.set(key,{key,title:t.name,kind:t.kind,days:[],order:g.cols.size});const col=g.cols.get(key),day=matrixOrder60(p,t);if(day!==null)col.days.push(day);}}return [...groups.values()].sort((a,b)=>a.label.localeCompare(b.label,'es')).map(g=>({...g,rows:g.rows.sort((a,b)=>a.name.localeCompare(b.name,'es')),cols:[...g.cols.values()].sort((a,b)=>{const mid=x=>x.days.length?x.days.slice().sort((a,b)=>a-b)[Math.floor(x.days.length/2)]:Infinity;return mid(a)-mid(b)||a.order-b.order;})}));}
function matrixReason60(p,t){if(t.espera75)return t.espera75;if(!['pendiente','sin_registro','no_entregado'].includes(t.status))return 'Registro cerrado o requiere revisión';if(!['confirmacion','evaluacion','checklist','resultado'].includes(t.kind))return 'Revisión individual';if((S.evidences||[]).some(ev=>ev.personId===p.id&&ev.taskId===t.id&&ev.status!=='anulada'))return 'Evidencia / firmas';if(examLastUI28(p,t))return 'Resultado digital';const a=examAssignmentUI28(p,t),ex=a&&(S.exams||[]).find(x=>x.id===a.examId);if(a&&(!ex||ex.status==='publicado'))return 'Evaluación digital';if(str(t.score)||(t.attempts||[]).length)return 'Resultado previo';return '';}
function matrixZone62_(p){return zoneKey(p.zone)||'POR CONFIRMAR';}
function matrixZones62_(all){return [...new Set(all.map(matrixZone62_))].sort((a,b)=>a.localeCompare(b,'es')).map(v=>({value:v,label:v==='POR CONFIRMAR'?'Por confirmar':v}));}
function matrixCourses62_(all,zone){return [...new Map(all.filter(p=>!zone||matrixZone62_(p)===zone).map(p=>{const c=matrixCourse60(p);return [c.key,{value:c.key,label:zone?c.label.slice(zone.length+3):c.label}];})).values()].sort((a,b)=>a.label.localeCompare(b.label,'es')||a.value.localeCompare(b.value,'es'));}
function matrixFilterOptions62_(all){
 const f=matrixFilter60,zones=matrixZones62_(all);
 if(f.zone&&!zones.some(x=>x.value===f.zone)){f.zone='';f.course='';}
 const courses=matrixCourses62_(all,f.zone);
 if(f.course&&!courses.some(x=>x.value===f.course))f.course='';
 return {zones,courses};
}
function matrixSyncFilters62_(all){
 const f=matrixFilter60,{zones,courses}=matrixFilterOptions62_(all),z=$('matrixZone60'),c=$('matrixCourse60');
 // Only refresh options whose available choices have changed; preserve keyboard focus.
 for(const [el,opts,v,empty] of [[z,zones,f.zone,'Todas las zonas'],[c,courses,f.course,'Todos los cursos']]){
  if(!el)continue;
  const key=JSON.stringify(opts);
  if(el.dataset.options62!==key){el.innerHTML=matrixOptions60(opts,v,empty);el.dataset.options62=key;}
  el.value=v;
 }
}
function matrixFilterList60(all){const f=matrixFilter60,q=norm(f.search);return all.filter(p=>(!q||norm(p.name).includes(q)||norm(p.payroll).includes(q))&&(!f.zone||matrixZone62_(p)===f.zone)&&(!f.course||matrixCourse60(p).key===f.course));}
function matrixClass60(p,t){const status=status27(p,t);return status==='Realizada'?'done60':status==='No aplica'?'na60':status==='Retrasada'?'late60':['Por firmar','Por validar'].includes(status)?'review60':['Programada','Por definir'].includes(status)?'future60':'pending60';}
function matrixCell60(p,t){if(!t)return '<td class="empty60" title="No hay actividad registrada para este ciclo">—</td>';const key=matrixKey60(p,t),reason=matrixReason60(p,t),closed=!openUI26(t),draft=matrixDraft60.get(key),status=status27(p,t),aria=p.name+' · '+t.name,showScore=t.kind!=='confirmacion'&&str(t.score)!=='';return `<td class="${matrixClass60(p,t)} ${draft?'staged60':''}" data-cell60="${e(key)}" title="${e(t.name)}"><div class="check60">${closed?`<input type="checkbox" disabled ${t.status==='realizada'?'checked':''} aria-label="${e(aria+' · '+status)}">`:reason?`<button class="detail60" data-matrix-detail60="${e(key)}" title="${e(reason)}">Revisar</button>`:`<input type="checkbox" data-matrix-check60="${e(key)}" ${draft?'checked':''} aria-label="${e(aria+' · Validar')}">`}</div>${!closed&&!reason&&t.kind!=='confirmacion'?`<input class="score60" type="number" min="0" max="100" step="any" data-matrix-score60="${e(key)}" placeholder="0–100" value="${e(draft?.score||'')}" aria-label="${e(aria+' · Calificación externa')}">`:showScore?`<b class="${Number(t.score)>=90?'good':'bad'}">${e(t.score)}/100</b>`:''}<div class="cellstatus60">${e(reason&&!closed?reason:status)}${t.due?`<small>${dateUI26(t.due)}${t.referenceDate?' *':''}</small>`:''}</div><button type="button" class="matrixMore60" data-matrix-detail60="${e(key)}" aria-label="${e('Detalle: '+aria)}" title="Consultar o corregir registro">Detalle</button></td>`;}
function matrixOptions60(items,value,empty){return `<option value="">${e(empty)}</option>`+items.map(x=>`<option value="${e(x.value)}" ${x.value===value?'selected':''}>${e(x.label)}</option>`).join('');}
function matrixReadScroll60(){document.querySelectorAll('[data-matrix-scroll60]').forEach(el=>matrixScroll60.set(el.dataset.matrixScroll60,{left:el.scrollLeft}));}
function matrixFind60(key){try{const [id,tid]=JSON.parse(key);const p=S.people.find(p=>p.id===id),a=(p?.tasks||[]).filter(t=>t.id===tid);return p&&a.length===1?{p,t:a[0]}:null;}catch(_){return null;}}
function matrixDraftUpdate60(){const n=matrixDraft60.size,b=$('matrixSave60'),c=$('matrixCount60'),clear=$('matrixClear60');if(c)c.textContent=n+(n===1?' validación':' validaciones')+' por guardar'+(n>500?' (máximo 500 por lote)':'');if(b)b.disabled=!n||n>500||busy;if(clear)clear.disabled=!n||busy;}
function matrixReset60(){matrixDraft60.clear();matrixRevision60=null;}
function matrixStage60(key,checked,score){const item=matrixFind60(key);if(!item||matrixReason60(item.p,item.t))return false;if(checked){if(matrixRevision60!==null&&matrixRevision60!==S.revision){notice('La base cambió. Descarta la selección y vuelve a marcar las actividades.',true);return false;}matrixRevision60=S.revision;matrixDraft60.set(key,{id:item.p.id,task:item.t.id,expectedStatus:item.t.status,score:item.t.kind==='confirmacion'?'':score});}else{matrixDraft60.delete(key);if(!matrixDraft60.size)matrixRevision60=null;}matrixDraftUpdate60();return true;}
function matrixSave60(){if(busy||!matrixDraft60.size)return;if(matrixRevision60!==S.revision){notice('La información cambió. Descarta y vuelve a seleccionar las actividades.',true);return;}const items=[...matrixDraft60.values()];if(items.length>500){notice('Guarda un máximo de 500 validaciones por lote.',true);return;}if(items.some(x=>{const a=matrixFind60(JSON.stringify([x.id,x.task]));return !a||matrixReason60(a.p,a.t)||a.t.status!==x.expectedStatus||(a.t.kind!=='confirmacion'&&(str(x.score)===''||!Number.isFinite(Number(x.score))||Number(x.score)<0||Number(x.score)>100));})){notice('Revisa las calificaciones externas y los registros seleccionados.',true);return;}if(!confirm('¿Confirmas '+items.length+' actividades cuya evidencia o resultado externo ya revisó RH? Se guardarán todas juntas, también las seleccionadas fuera del filtro actual.'))return;matrixReadScroll60();$('matrixSave60').disabled=true;action26('matrixValidate60',{items,confirmed:true}).then(result=>{if(result&&result.validated===items.length){matrixReset60();if(page==='Seguimiento')drawFollow26();notice(result.validated+' actividades validadas y registradas.');}else if(result){notice('No se confirmó el número de registros. Actualiza antes de repetir.',true);}matrixDraftUpdate60();});}

// V0.6.3 — una lista continua, sin secciones por curso ni desplazamiento vertical interno.
const matrixRole63_=r=>({teoria:'Teoría',practica:'Práctica',menti:'Mente',jefe:'Jefe'}[r]||r||'Responsable no definido');
const matrixType63_=k=>({confirmacion:'Confirmación',evaluacion:'Evaluación',checklist:'Checklist',resultado:'Resultado'}[k]||k||'Tipo no definido');
function matrixCombined63_(list,attention){
 const count=p=>attention.byPerson.get(p.id)||0;
 const rows=list.slice().sort((a,b)=>Number(count(b)>0)-Number(count(a)>0)||str(a.name).localeCompare(str(b.name),'es')||str(a.payroll).localeCompare(str(b.payroll),'es'));
 const cols=new Map(),entries=new Map();
 for(const p of rows){
  const cells=new Map(),seen=new Map(),idCounts=new Map();
  for(const t of p.tasks||[])idCounts.set(t.id,(idCounts.get(t.id)||0)+1);
  // Repeated activities with identical display labels are never lost: reserve a slot per record.
  const tasks=(p.tasks||[]).map((t,i)=>({t,i,day:matrixOrder60(p,t)})).sort((a,b)=>(a.day??Infinity)-(b.day??Infinity)||a.i-b.i);
  for(const {t,day} of tasks){
   const root=JSON.stringify([norm(t.name)||norm(t.id),norm(t.kind),norm(t.role)]);
   const slot=(seen.get(root)||0)+1;seen.set(root,slot);
   const key=JSON.stringify([root,slot]);
   if(!cols.has(key))cols.set(key,{key,title:t.name||'Actividad',kind:t.kind,role:t.role,root,slot,days:[],order:cols.size});
   const col=cols.get(key);if(day!==null)col.days.push(day);
   cells.set(key,{task:t,ambiguous:idCounts.get(t.id)>1});
  }
  entries.set(p.id,cells);
 }
 const rootsByTitle=new Map();
 for(const col of cols.values()){
  const title=norm(col.title);
  if(!rootsByTitle.has(title))rootsByTitle.set(title,new Set());
  rootsByTitle.get(title).add(col.root);
 }
 const mid=x=>x.days.length?x.days.slice().sort((a,b)=>a-b)[Math.floor(x.days.length/2)]:Infinity;
 const columns=[...cols.values()].sort((a,b)=>mid(a)-mid(b)||a.order-b.order);
 for(const col of columns){
  col.label=col.title+(col.slot>1?' · Registro '+col.slot:'');
  col.disambiguate=rootsByTitle.get(norm(col.title)).size>1;
 }
 return {rows,columns,entries};
}
function matrixCombinedCell63_(p,item){
 if(!item)return matrixCell60(p,null);
 if(item.ambiguous)return `<td class="review60" title="${e(item.task.name)} · ID repetido en el expediente; consultar antes de validar">Revisar expediente<small>Registro duplicado</small></td>`;
 return matrixCell60(p,item.task);
}
function matrixTable63_(list,attention){
 if(!list.length)return '<p>No hay mentes con estos filtros.</p>';
 const {rows,columns,entries}=matrixCombined63_(list,attention);
 return `<div class="matrixList63"><div class="matrixTopScroll63" id="matrixTopScroll63" tabindex="0" aria-label="Desplazamiento horizontal de actividades" hidden><div id="matrixTrack63"></div></div><div class="matrixScroll60 matrixScroll63" data-matrix-scroll60="unica63" id="matrixScroll63" tabindex="0" aria-label="Lista completa de mentes y actividades; desplaza horizontalmente si es necesario"><table class="matrix60 matrix63"><thead><tr><th class="fixed60" scope="col">Mente / nómina</th><th class="course63" scope="col">Curso</th>${columns.map(c=>`<th scope="col" title="${e(c.label+' · '+matrixType63_(c.kind)+' · '+matrixRole63_(c.role))}">${e(c.label)}${c.disambiguate?`<small>${e(matrixType63_(c.kind)+' · '+matrixRole63_(c.role))}</small>`:''}</th>`).join('')}${columns.length?'':'<th scope="col">Sin actividades registradas</th>'}<th scope="col">Avance</th></tr></thead><tbody>${rows.map(p=>{
  const tasks=p.tasks||[],cells=entries.get(p.id),app=tasks.filter(t=>t.status!=='no_aplica'&&!t.espera75),closed=app.filter(t=>t.status==='realizada').length,course=matrixCourse60(p).label;
  return `<tr><td class="fixed60"><button class="namebtn27" data-matrix-person60="${e(p.id)}"><b>${e(p.name)}</b><small>Nómina ${e(p.payroll||'—')}</small><small>${e(p.position)} · ${e(p.location||zoneUI26(p))}</small></button></td><td class="course63" title="${e(course)}">${e(course)}</td>${columns.map(c=>matrixCombinedCell63_(p,cells.get(c.key))).join('')}${columns.length?'':'<td>Sin cronograma</td>'}<td class="advance60"><b>${app.length?Math.round(closed*100/app.length)+'%':'—'}</b><small>${closed}/${app.length}</small></td></tr>`;
 }).join('')}</tbody></table></div></div>`;
}
function matrixHorizontal63_(){
 const list=$('matrixScroll63'),rail=$('matrixTopScroll63'),track=$('matrixTrack63');
 if(!list||!rail||!track)return;
 const nav=$('nav'),save=$('matrixSave60')?.closest('.matrixSavebar60');
 if(save&&nav)save.style.top=nav.offsetHeight+'px';
 rail.style.top=((nav?.offsetHeight||0)+(save?.offsetHeight||0))+'px';
 const visible=list.scrollWidth>list.clientWidth+1;
 rail.hidden=!visible;
 track.style.width=list.scrollWidth+'px';
 if(visible)rail.scrollLeft=list.scrollLeft;
}
function matrixBindHorizontal63_(){
 const list=$('matrixScroll63'),rail=$('matrixTopScroll63');
 if(!list||!rail)return;
 const old=matrixScroll60.get('unica63');
 if(old)list.scrollLeft=old.left;
 matrixHorizontal63_();
 list.onscroll=()=>{if(!rail.hidden&&rail.scrollLeft!==list.scrollLeft)rail.scrollLeft=list.scrollLeft;};
 rail.onscroll=()=>{if(!rail.hidden&&list.scrollLeft!==rail.scrollLeft)list.scrollLeft=rail.scrollLeft;};
}
function matrixResetHorizontal63_(){
 const list=$('matrixScroll63'),rail=$('matrixTopScroll63');
 if(list)list.scrollLeft=0;
 if(rail)rail.scrollLeft=0;
 matrixScroll60.delete('unica63');
}
window.addEventListener('resize',matrixHorizontal63_);

function matrixDraw60(){const host=$('followTable26');if(!host)return;matrixReadScroll60();if(matrixDraft60.size&&matrixRevision60!==S.revision){matrixReset60();notice('La base cambió. Se limpiaron las marcas no guardadas; vuelve a revisarlas.',true);}const all=S.people.filter(followUI26);matrixSyncFilters62_(all);const list=matrixFilterList60(all),attention=activityCounts61_(list);const wait=list.reduce((n,p)=>n+(p.tasks||[]).filter(t=>t.espera75).length,0),total=list.reduce((n,p)=>n+(p.tasks||[]).length,0),done=list.reduce((n,p)=>n+(p.tasks||[]).filter(t=>t.status==='realizada').length,0),na=list.reduce((n,p)=>n+(p.tasks||[]).filter(t=>t.status==='no_aplica').length,0);host.innerHTML=`<div class="matrixStats60"><b>${list.length} mentes</b><span>${done} realizadas</span><span class="bad">${attention.total} por atender hoy</span><span>${total-done-na-wait} pendientes</span><span>${wait} en espera</span><span>${na} no aplica</span><span>${total} registros</span></div><div class="legend60"><span class="done60">Realizada</span><span class="late60">Retrasada</span><span class="pending60">Pendiente</span><span class="future60">Programada / sin fecha</span><span class="review60">Evidencia o firma</span><span class="na60">No aplica</span></div>${matrixTable63_(list,attention)}<p class="sub">* Fecha histórica de referencia. — Sin actividad registrada en ese ciclo. El avance refleja registros realizados, no aprobación académica. No se crean actividades a partir de una columna vacía.</p>`;matrixBindHorizontal63_();host.querySelectorAll('[data-matrix-check60]').forEach(cb=>cb.onchange=()=>{const key=cb.dataset.matrixCheck60,cell=cb.closest('td'),inp=cell.querySelector('[data-matrix-score60]');if(cb.checked&&inp&&(inp.value===''||!inp.checkValidity())){cb.checked=false;inp.focus();notice('Captura primero la calificación externa (0–100).',true);return;}if(!matrixStage60(key,cb.checked,inp?inp.value:'')){cb.checked=matrixDraft60.has(key);return;}cell.classList.toggle('staged60',cb.checked);});host.querySelectorAll('[data-matrix-score60]').forEach(inp=>inp.oninput=()=>{const cell=inp.closest('td'),cb=cell.querySelector('[data-matrix-check60]');if(inp.value!==''&&inp.checkValidity()){cb.checked=matrixStage60(inp.dataset.matrixScore60,true,inp.value);}else{cb.checked=false;matrixStage60(inp.dataset.matrixScore60,false,'');}cell.classList.toggle('staged60',cb.checked);});host.querySelectorAll('[data-matrix-person60]').forEach(b=>b.onclick=()=>{if(matrixDraft60.size){notice('Guarda o descarta las marcas antes de abrir otro expediente.',true);return;}openPerson(b.dataset.matrixPerson60);});host.querySelectorAll('[data-matrix-detail60]').forEach(b=>b.onclick=()=>{if(matrixDraft60.size){notice('Guarda o descarta las marcas antes de abrir el detalle.',true);return;}const a=matrixFind60(b.dataset.matrixDetail60);if(a)openActivity27(a.p,a.t);});matrixDraftUpdate60();}
// Sustituir únicamente la vista Seguimiento; otras rutas y comunicaciones permanecen intactas.
follow26=function(){
 const all=S.people.filter(followUI26),f=matrixFilter60,{zones,courses}=matrixFilterOptions62_(all);
 layout('Seguimiento de mentes','Marca las actividades comprobadas y guarda las validaciones.',`<div class="toolbar matrixFilters60 matrixFilters62"><input id="matrixSearch60" aria-label="Nombre o nómina" placeholder="Nombre o nómina" value="${e(f.search)}"><select id="matrixZone60" aria-label="Zona">${matrixOptions60(zones,f.zone,'Todas las zonas')}</select><select id="matrixCourse60" aria-label="Curso">${matrixOptions60(courses,f.course,'Todos los cursos')}</select></div><div class="matrixSavebar60"><b id="matrixCount60"></b><button id="matrixClear60">Descartar marcas</button><button class="primary" id="matrixSave60">Guardar validaciones</button></div><div id="followTable26" class="matrixFull63"></div>`);
 $('matrixSearch60').oninput=()=>{f.search=$('matrixSearch60').value;drawFollow26();};
 $('matrixZone60').onchange=()=>{f.zone=$('matrixZone60').value;matrixResetHorizontal63_();matrixSyncFilters62_(S.people.filter(followUI26));drawFollow26();};
 $('matrixCourse60').onchange=()=>{f.course=$('matrixCourse60').value;matrixResetHorizontal63_();drawFollow26();};
 $('matrixSave60').onclick=matrixSave60;
 $('matrixClear60').onclick=()=>{if(matrixDraft60.size&&confirm('¿Descartar todas las marcas sin guardar?')){matrixReset60();drawFollow26();}};
 drawFollow26();
};
drawFollow26=matrixDraw60;
const matrixNavigateBase60=navigate;navigate=function(p){if(page==='Seguimiento'&&p!=='Seguimiento'&&matrixDraft60.size){if(busy||!confirm('Hay validaciones sin guardar. ¿Salir y descartar las marcas?'))return;matrixReset60();}matrixNavigateBase60(p);};
window.addEventListener('beforeunload',ev=>{if(matrixDraft60.size){ev.preventDefault();ev.returnValue='';}});


// V0.6.1 — alertas visuales de pendientes; no realiza consultas ni escrituras adicionales.
function rhActive61_(p){return eligible(p)&&norm(p.employment)==='A'&&norm(p.legacyStatus)!=='COMPLETO';}
function activityCounts61_(people){
 const day=today(),last=new Map(),byPerson=new Map();let total=0;
 for(const ev of S.evidences||[])last.set(JSON.stringify([ev.personId,ev.taskId]),ev.status);
 for(const p of people){
  let n=0;
  for(const t of p.tasks||[]){
   if(!openUI26(t)||t.espera75)continue;
   const status=last.get(JSON.stringify([p.id,t.id]));
   if(status==='firmas'||status==='revision'||(goodDate(t.due)&&t.due<=day))n++;
  }
  byPerson.set(p.id,n);total+=n;
 }
 return {total,byPerson};
}
function pendingComm61_(c){return c.status==='Preparado'&&c.week===weekUI26(today()).start;}
function commLog61_(){
 const all=(S.communications||[]).slice().reverse();
 // No ocultar un caso contado, aunque la bitácora supere los 30 registros.
 const pending=all.filter(pendingComm61_);
 return pending.concat(all.filter(c=>!pendingComm61_(c)).slice(0,Math.max(0,30-pending.length)));
}
function prioritizeMatrix61_(groups,attention){
 const count=p=>attention.byPerson.get(p.id)||0;
 const totals=new Map();
 for(const g of groups){
  g.rows.sort((a,b)=>Number(count(b)>0)-Number(count(a)>0)||a.name.localeCompare(b.name,'es'));
  totals.set(g.key,g.rows.some(p=>count(p)>0));
 }
 groups.sort((a,b)=>Number(totals.get(b.key))-Number(totals.get(a.key))||a.label.localeCompare(b.label,'es'));
}
function pendingAlerts61_(){
 const people=S.people||[];
 return {
  follow:activityCounts61_(people.filter(followUI26)).total,
  assign:people.filter(p=>rhActive61_(p)&&!rhIsComplete59_(p)).length,
  comm:(S.communications||[]).filter(pendingComm61_).length
 };
}
const alertLabels61_={
 follow:(n)=>n+' '+(n===1?'actividad por atender hoy':'actividades por atender hoy')+' (vencidas, con fecha de hoy o con firma/evidencia pendiente)',
 assign:(n)=>n+' '+(n===1?'mente con asignación por completar':'mentes con asignaciones por completar')+' (todos los activos sin cierre)',
 comm:(n)=>n+' '+(n===1?'mensaje preparado sin confirmar':'mensajes preparados sin confirmar')+' de esta semana'
};
function alerts61_(){
 if(!admin)return;
 const nav=$('nav');
 if(!nav||!nav.querySelector('[data-page]'))return;
 nav.classList.add('alertsNav61');
 for(const [route,key] of [['Seguimiento','follow'],['Administración','assign'],['Comunicaciones','comm']]){
  const button=Array.from(nav.querySelectorAll('button[data-page]')).find(b=>b.dataset.page===route);
  if(button)button.dataset.alert61=key;
 }
 const counts=pendingAlerts61_();
 for(const button of document.querySelectorAll('button[data-alert61]')){
  const key=button.dataset.alert61,n=counts[key]||0,old=button.querySelector('.alertBadge61');
  if(!n){
   if(old)old.remove();
   button.classList.remove('hasAlert61');
   if(button.dataset.alertBase61){button.removeAttribute('aria-label');button.removeAttribute('title');delete button.dataset.alertBase61;}
   continue;
  }
  if(!button.dataset.alertBase61)button.dataset.alertBase61=button.textContent.trim();
  const desc=alertLabels61_[key](n);
  button.classList.add('hasAlert61');button.title=desc;
  button.setAttribute('aria-label',button.dataset.alertBase61+' · '+desc);
  const badge=old||document.createElement('span');
  if(!old){badge.className='alertBadge61';badge.setAttribute('aria-hidden','true');button.appendChild(badge);}
  badge.textContent=String(n);
 }
}
// Los contadores no deben obstaculizar un guardado confirmado, aun ante datos inconsistentes.
function safeAlerts61_(){try{alerts61_();}catch(err){console.warn('No se pudieron actualizar los contadores visuales de Mentori.');}}
const beforeAlertsRender61=render;
render=function(){if(admin&&page==='Administración')page='AsignacionesRH';beforeAlertsRender61();safeAlerts61_();};
const beforeAlertsLive61=markLive30;
markLive30=function(){beforeAlertsLive61();safeAlerts61_();};
const beforeAlertsNavigate61=navigate;
navigate=function(next){
 if(admin&&next==='Administración')next='AsignacionesRH';
 // Abrir la lista desde el menú muestra el universo que representa el contador, sin filtros previos.
 if(page!==next&&!(page==='Seguimiento'&&matrixDraft60.size)){
  if(next==='AsignacionesRH')rhFilters59={zone:'',area:'',status:'pending',scope:'all',search:''};
  if(next==='Seguimiento')matrixFilter60={zone:'',course:'',search:''};
 }
 beforeAlertsNavigate61(next);
};


// Agrupación de Administración: menú superior + una sola fila de opciones por grupo.
const groupsAdmin62_=[
 {key:'mentes',label:'Mentes',defaultPage:'AsignacionesRH',alert:'assign',tabs:[['AsignacionesRH','Asignaciones RH','assign'],['Colaboradores','Expedientes e inscripciones','']]},
 {key:'cursos',label:'Cursos y evaluaciones',defaultPage:'Programas',tabs:[['Programas','Programas y cronogramas',''],['Instrumentos','Instrumentos',''],['Evaluaciones','Evaluaciones del mente','']]},
 {key:'config',label:'Configuración',defaultPage:'ConfiguracionRH',tabs:[['ConfiguracionRH','Configuración','']]}
];
function adminGroup62_(route){return groupsAdmin62_.find(g=>g.tabs.some(t=>t[0]===route));}
function adminNav62_(route){
 const group=adminGroup62_(route);if(!admin||!group)return '';
 const button=(target,label,selected,alert,current)=>`<button type="button" class="${selected?'sel':''}" data-admin62="${e(target)}"${alert?` data-alert61="${e(alert)}"`:''}${selected?` aria-current="${current}"`:''}>${e(label)}</button>`;
 return `<section class="adminNav62" aria-label="Administración"><div class="adminGroups62" role="group" aria-label="Administración">${groupsAdmin62_.map(g=>button(g.defaultPage,g.label,g.key===group.key,g.alert,'true')).join('')}</div>${group.tabs.length>1?`<div class="adminTabs62" role="group" aria-label="${e(group.label)}">${group.tabs.map(t=>button(t[0],t[1],t[0]===route,t[2],'page')).join('')}</div>`:''}</section>`;
}
const beforeAdminLayout62=layout;
layout=function(title,sub,body){
 beforeAdminLayout62(title,sub,body);
 const markup=adminNav62_(page);
 if(!markup)return;
 $('app').insertAdjacentHTML('afterbegin',markup);
 $('app').querySelectorAll('[data-admin62]').forEach(b=>b.onclick=()=>navigate(b.dataset.admin62));
 safeAlerts61_();
};


// V0.7.1 — interfaz única para mentores, acceso por nómina sin contraseña.
const MENTOR_URL70='https://script.google.com/macros/s/AKfycbyzCiNPeBXP0QPPT3xtmtnwpFPTqmKFClYc0sSntyMR-2w84yhDIC5Ast8DgwEK_-HT0A/exec?mentor=1';
const MENTOR_STORAGE70='mentori.mentor.session71';
let mentorMode70=false,mentorToken70='',mentorScreen70='pending',mentorPersonId70='',mentorBusy70=false,mentorSubmission70='',mentorSeq70=0;
function mentorRoleLabel70(r){return ({teoria:'Mentor teórico',practica:'Mentor práctico',menti:'Mente',jefe:'Jefe'}[r]||r||'Sin responsable');}
function mentorStored70(){try{localStorage.removeItem('mentori.mentor.session70');return localStorage.getItem(MENTOR_STORAGE70)||'';}catch(_){return '';}}
function mentorStore70(v){try{if(v)localStorage.setItem(MENTOR_STORAGE70,v);else localStorage.removeItem(MENTOR_STORAGE70);return true;}catch(_){return false;}}
function mentorRandom70(){const b=new Uint8Array(32);crypto.getRandomValues(b);return Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');}
let mentorQuery73='',mentorReq73=0,mentorTimer73=0;
function mentorRpc70(action,data={}){
 if(action==='login'||action==='get')data={pageSize:25,...data};
 return new Promise((resolve,reject)=>{
  let done=false;const timer=setTimeout(()=>finish(reject,Error('No hubo respuesta del servidor. Intenta nuevamente.')),90000);
  function finish(cb,v){if(done)return;done=true;clearTimeout(timer);cb(v);}
  try{window.mentoriaRequest(action,{...data,...(action==='login'?{}:{token:mentorToken70})}).then(r=>finish(resolve,r),err=>finish(reject,err));}catch(err){finish(reject,err);}
 });
}
function mentorForget70(){mentorQuery73='';mentorReq73++;clearTimeout(mentorTimer73);mentorToken70='';portalData26=null;mentorPersonId70='';mentorSubmission70='';mentorSeq70++;mentorStore70('');}
function mentorAuthError70(err){
 if(!String(err?.message||err).includes('MENTOR70_AUTH:'))return false;
 mentorForget70();mentorBusy70=false;mentorLoginView70('Tu sesión terminó. Ingresa nuevamente.');return true;
}
function mentorLoginView70(msg=''){
 admin=false;S=blank();$('nav').innerHTML='';$('identity').textContent='Portal del mentor';$('snapBar30').hidden=true;
 layout('Portal del mentor','Consulta tus pendientes y el avance de tus mentes.',`<div class="card mentorLogin70"><form id="mentorLogin70"><label>Número de nómina<input id="mentorPayroll70" name="payroll" inputmode="numeric" pattern="[0-9]{1,20}" autocomplete="username" maxlength="20" required></label><label class="mentorRemember70"><input id="mentorRemember70" type="checkbox"> Recordar sesión en mi dispositivo personal</label><button class="primary fullbtn" id="mentorEnter70">Ingresar</button><p class="bad" id="mentorLoginError70" role="alert">${e(msg)}</p></form></div>`);
 $('mentorLogin70').onsubmit=async ev=>{
  ev.preventDefault();if(mentorBusy70)return;mentorBusy70=true;
  const b=$('mentorEnter70'),error=$('mentorLoginError70'),payroll=$('mentorPayroll70').value.trim(),remember=$('mentorRemember70').checked;
  b.disabled=true;b.textContent='Ingresando…';error.textContent='';
  try{const r=await mentorRpc70('login',{payroll,remember});if(!r||!r.token||!Array.isArray(r.items)||!Array.isArray(r.people))throw Error('Respuesta de acceso inválida.');
   mentorToken70=r.token;portalData26={week:r.week,items:r.items,people:r.people,mentor:r.mentor,page73:r.page73};mentorScreen70='pending';mentorPersonId70='';
   mentorStore70(remember?mentorToken70:'');mentorHome70();
  }catch(err){error.textContent=err.message||String(err);b.disabled=false;b.textContent='Ingresar';}
  finally{mentorBusy70=false;}
 };
}
async function mentorStart70(){
 mentorMode70=true;admin=false;S=blank();adminToken42='';portalToken26='';$('nav').innerHTML='';$('snapBar30').hidden=true;
 const stored=mentorStored70();if(!stored){mentorLoginView70();return;}
 mentorToken70=stored;layout('Portal del mentor','Consultando tu sesión…','');
 try{portalData26=await mentorRpc70('get');mentorScreen70='pending';mentorHome70();}
 catch(err){mentorForget70();mentorLoginView70('Ingresa nuevamente con tu número de nómina.');}
}
async function mentorLogout70(){
 if(mentorBusy70||portalBusy26)return;
 if(($('portalForm26')||$('mentorFeedback28'))&&!confirm('¿Cerrar sesión sin guardar el registro?'))return;
 mentorBusy70=true;try{await mentorRpc70('logout');}catch(_){/* limpiar incluso si no hay conexión */}
 finally{mentorForget70();mentorBusy70=false;mentorLoginView70('Sesión cerrada en este dispositivo.');}
}
function mentorNav70(){
 $('identity').textContent=portalData26?.mentor?.name||'Portal del mentor';
 const n=portalData26?.page73?.totalItems??portalData26?.items?.length??0;
 $('nav').innerHTML=`<button data-mentor-tab70="pending" class="${mentorScreen70==='pending'?'sel':''}">Mis pendientes${n?' ('+n+')':''}</button><button data-mentor-tab70="roster" class="${mentorScreen70!=='pending'?'sel':''}">Mis mentes</button><button id="mentorLogout70">Cerrar sesión</button>`;
 $('nav').querySelectorAll('[data-mentor-tab70]').forEach(b=>b.onclick=()=>{if(mentorBusy70||portalBusy26)return;if(($('portalForm26')||$('mentorFeedback28'))&&!confirm('¿Salir sin guardar el registro?'))return;mentorSeq70++;mentorReq73++;clearTimeout(mentorTimer73);const reset=!!mentorQuery73;mentorQuery73='';mentorScreen70=b.dataset.mentorTab70;mentorPersonId70='';if(reset)mentorFetch73_(false);else mentorHome70();});
 $('mentorLogout70').onclick=mentorLogout70;
}
function mentorActionLabel70(t){return t.feedback?'Registrar retroalimentación':t.sign?'Revisar y firmar':'Registrar actividad';}
function mentorStateClass70(status){return status==='Vencida'?'bad':status==='Realizada'?'good':['Pendiente','Por validar RH','Por firmar','Retroalimentación pendiente'].includes(status)?'warn':'muted';}
function mentorHome70(){
 if(!mentorToken70||!portalData26){mentorLoginView70();return;}
 mentorNav70();
 if(mentorScreen70==='person'&&mentorPersonId70){mentorDetailScreen70(mentorPersonId70);return;}
 const data=portalData26,pg=data.page73||{},roster=mentorScreen70==='roster',q=mentorQuery73;
 const more=pg.next!=null&&pg.next<(roster?pg.totalPeople:pg.totalItems)?'<button class="fullbtn" id="mentorMore73">Cargar más</button>':'';
 const toolbar=`<div class="mentorToolbar70"><input id="mentorFind70" placeholder="Buscar mente" aria-label="Buscar mente" value="${e(q)}"><button id="mentorRefresh70">Actualizar</button></div>`;
 if(roster){
  layout('Mis mentes','Selecciona un mente para consultar su avance y actividades.',toolbar+`<div id="mentorRoster70" class="mentorList70">${(data.people||[]).map(p=>`<button class="mentorPerson70" data-mentor-person70="${e(p.id)}"><div class="split"><b>${e(p.name)}</b><b>${p.progress===null?'—':p.progress+'%'}</b></div><div class="sub">${e(p.course)} · ${e(p.roles.map(mentorRoleLabel70).join(' / '))}</div><div class="progress"><span style="width:${Math.min(100,Math.max(0,p.progress||0))}%"></span></div><small>${p.done}/${p.total} realizadas · ${p.pending} por atender por ti</small></button>`).join('')||(q?'<p>Sin coincidencias.</p>':'<p>No tienes mentes vinculados. Solicita a RH que revise tus asignaciones.</p>')}</div>`+more);
  $('app').querySelectorAll('[data-mentor-person70]').forEach(b=>b.onclick=()=>{mentorReq73++;mentorScreen70='person';mentorPersonId70=b.dataset.mentorPerson70;mentorDetailScreen70(mentorPersonId70);});
 }else{
  layout('Mis pendientes','Actividades vencidas y por atender de la semana.',toolbar+`<div class="mentorSummary70"><b>${pg.totalItems??data.items.length} por atender</b><span class="bad">${pg.late??data.items.filter(t=>t.late).length} vencidas</span></div><div id="mentorPending70" class="mentorList70">${data.items.map((t,i)=>`<div class="mentorPendingRow70"><div><b>${e(t.name)}</b><div>${e(t.task)}</div><small class="${t.late?'bad':'muted'}">${t.late?'Vencida · ':''}${dateUI26(t.due)} · ${e(mentorRoleLabel70(t.role))}</small></div><button class="primary" data-mentor-open70="${i}">${e(mentorActionLabel70(t))}</button></div>`).join('')||(q?'<p>Sin coincidencias.</p>':'<p>No tienes actividades por atender esta semana.</p>')}</div>`+more);
  $('app').querySelectorAll('[data-mentor-open70]').forEach(b=>b.onclick=()=>{mentorReq73++;mentorOpen70(data.items[+b.dataset.mentorOpen70]);});
 }
 $('mentorFind70').oninput=ev=>{mentorQuery73=ev.target.value;mentorReq73++;clearTimeout(mentorTimer73);mentorTimer73=setTimeout(()=>mentorFetch73_(false),300);};
 $('mentorRefresh70').onclick=mentorRefresh70;
 if($('mentorMore73'))$('mentorMore73').onclick=()=>mentorFetch73_(true);
}
async function mentorFetch73_(more){
 const base=portalData26,screen=mentorScreen70,token=mentorToken70,seq=++mentorReq73,q=mentorQuery73;
 if(!token||!base||screen==='person'||(more&&base.page73?.next==null))return;
 const input=$('mentorFind70'),focused=input&&document.activeElement===input,caret=focused?input.selectionStart:null;
 const btn=$('mentorMore73');if(btn)btn.disabled=true;
 try{
  const r=await mentorRpc70('get',{offset:more?base.page73.next:0,query:q,pageSize:25});
  if(seq!==mentorReq73||token!==mentorToken70||screen!==mentorScreen70)return;
  if(more){r.items=base.items.concat(r.items);r.people=base.people.concat(r.people);}
  portalData26=r;mentorHome70();
  if(focused&&$('mentorFind70')){const el=$('mentorFind70');el.focus();if(caret!==null)el.setSelectionRange(caret,caret);}
 }catch(err){if(seq===mentorReq73&&!mentorAuthError70(err))notice(err.message,true);}
 finally{if(btn&&btn.isConnected)btn.disabled=false;}
}
async function mentorRefresh70(){
 mentorQuery73='';mentorReq73++;clearTimeout(mentorTimer73);
 if(mentorBusy70)return;mentorBusy70=true;const b=$('mentorRefresh70');if(b)b.disabled=true;
 try{portalData26=await mentorRpc70('get');mentorHome70();}catch(err){if(!mentorAuthError70(err))notice(err.message,true);}
 finally{mentorBusy70=false;if(b)b.disabled=false;}
}
async function mentorDetailScreen70(id){
 if(!mentorToken70)return;const seq=++mentorSeq70;mentorNav70();
 layout('Mis mentes','Consultando expediente…','<p class="muted">Cargando actividades.</p>');
 try{
  const r=await mentorRpc70('person',{personId:id});if(seq!==mentorSeq70||mentorPersonId70!==id||!mentorToken70)return;
  const p=r.person;layout(e(p.name),e(p.position+' · '+p.course),`<div class="mentorToolbar70"><button id="mentorBack70">Volver a mis mentes</button></div><div class="mentorSummary70"><b>${p.done}/${p.total} realizadas ${p.progress===null?'':'· '+p.progress+'%'}</b><span class="bad">${p.pending} por atender por ti</span></div><div class="progress mentorProgress70"><span style="width:${Math.min(100,Math.max(0,p.progress||0))}%"></span></div><div class="mentorList70">${r.tasks.map((t,i)=>`<div class="mentorPendingRow70"><div><b>${e(t.name)}</b><div class="sub">${e(mentorRoleLabel70(t.role))} · ${t.due?dateUI26(t.due):'Sin fecha'}</div><small class="${mentorStateClass70(t.status)}">${e(t.status)}${t.score!==''?' · '+e(t.score)+'/100':''}</small></div>${t.action?`<button class="primary" data-mentor-detail-open70="${i}">${e(mentorActionLabel70(t.action))}</button>`:'<span class="sub">Sólo consulta</span>'}</div>`).join('')||'<p>El expediente aún no tiene actividades programadas.</p>'}</div>`);
  $('mentorBack70').onclick=()=>{mentorSeq70++;mentorScreen70='roster';mentorPersonId70='';mentorHome70();};
  $('app').querySelectorAll('[data-mentor-detail-open70]').forEach(b=>b.onclick=()=>mentorOpen70(r.tasks[+b.dataset.mentorDetailOpen70].action));
 }catch(err){if(seq!==mentorSeq70)return;if(!mentorAuthError70(err)){mentorScreen70='roster';mentorPersonId70='';mentorHome70();notice(err.message,true);}}
}
async function mentorOpen70(item){
 if(!item||mentorBusy70||portalBusy26)return;const seq=++mentorSeq70;mentorBusy70=true;
 try{const t=await mentorRpc70('open',{personId:item.personId,taskId:item.taskId,evidenceId:item.evidenceId});if(seq===mentorSeq70&&mentorToken70){mentorSubmission70=mentorRandom70();portalForm26(t);}}
 catch(err){if(!mentorAuthError70(err))notice(err.message,true);}
 finally{mentorBusy70=false;}
}
// Reutiliza formulario y firma manuscrita del portal anterior. Mantiene intactos mente y jefe.
const oldPortalHome70=portalHome26;
portalHome26=function(){if(mentorMode70){mentorHome70();return;}return oldPortalHome70();};
const oldPortalCall70=portalCall26;
portalCall26=async function(action,data){
 if(!mentorMode70)return oldPortalCall70(action,data);
 try{return await mentorRpc70(action,{...data,...(action==='submit'?{submission70:mentorSubmission70}:{})});}
 catch(err){mentorAuthError70(err);throw err;}
};

init();

window.mentoriClientLoaded262 = true;
