import { useState, FormEvent, useMemo } from "react";
import { AppLayout } from "@/components/layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { NativeSelect, type NativeSelectOption } from "@/components/ui/native-select";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { PIMSection, PIMFormFooter } from "@/components/pim/PIMSection";
import {
  useDependents, useEmergencyContacts, useAddresses, useEmployeeDocuments,
  useWorkExperience, useEducation, useEmployeeSkills, useEmployeeLanguages,
  useSkillsCatalog, useLanguagesCatalog,
  usePIMUpsert, usePIMDelete,
  type Dependent, type EmergencyContact, type Address, type EmployeeDocument,
  type WorkExperience, type Education, type EmployeeSkill, type EmployeeLanguage,
} from "@/hooks/usePIM";

function fd<T extends Record<string, unknown>>(e: FormEvent<HTMLFormElement>): T {
  const data = new FormData(e.currentTarget);
  const obj: Record<string, unknown> = {};
  data.forEach((v, k) => (obj[k] = v === "" ? null : v));
  return obj as T;
}

const RELATIONSHIP_OPTIONS: NativeSelectOption[] = [
  { value: "conjuge", label: "Cônjuge" },
  { value: "filho", label: "Filho(a)" },
  { value: "pai", label: "Pai" },
  { value: "mae", label: "Mãe" },
  { value: "outro", label: "Outro" },
];

const ADDRESS_TYPE_OPTIONS: NativeSelectOption[] = [
  { value: "residential", label: "Residencial" },
  { value: "commercial", label: "Comercial" },
  { value: "other", label: "Outro" },
];

const DOC_TYPE_OPTIONS: NativeSelectOption[] = [
  "RG","CPF","CNH","Passaporte","Título de Eleitor","PIS/PASEP","CTPS","Reservista","Outro",
].map((v) => ({ value: v, label: v }));

const DEGREE_OPTIONS: NativeSelectOption[] = [
  { value: "fundamental", label: "Fundamental" },
  { value: "medio", label: "Médio" },
  { value: "tecnico", label: "Técnico" },
  { value: "graduacao", label: "Graduação" },
  { value: "pos", label: "Pós-graduação" },
  { value: "mba", label: "MBA" },
  { value: "mestrado", label: "Mestrado" },
  { value: "doutorado", label: "Doutorado" },
  { value: "outro", label: "Outro" },
];

const PROFICIENCY_OPTIONS: NativeSelectOption[] = [
  { value: "1", label: "1 — Iniciante" },
  { value: "2", label: "2 — Básico" },
  { value: "3", label: "3 — Intermediário" },
  { value: "4", label: "4 — Avançado" },
  { value: "5", label: "5 — Especialista" },
];

const LANG_LEVELS = [
  { value: "basico", label: "Básico" },
  { value: "intermediario", label: "Intermediário" },
  { value: "avancado", label: "Avançado" },
  { value: "fluente", label: "Fluente" },
  { value: "nativo", label: "Nativo" },
];

/* ============ DEPENDENTES ============ */
function DependentForm({ item, onDone, uid }: { item: Partial<Dependent> | null; onDone: () => void; uid: string }) {
  const upsert = usePIMUpsert("employee_dependents", uid);
  const [relationship, setRelationship] = useState(item?.relationship ?? "filho");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = fd<Partial<Dependent>>(e);
    upsert.mutate({ ...v, relationship, id: item?.id }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div><Label>Nome completo</Label><Input name="full_name" required defaultValue={item?.full_name ?? ""} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Relação</Label>
          <NativeSelect options={RELATIONSHIP_OPTIONS} value={relationship} onValueChange={setRelationship} />
        </div>
        <div><Label>Data de nascimento</Label><Input type="date" name="birth_date" defaultValue={item?.birth_date ?? ""} /></div>
      </div>
      <div><Label>CPF</Label><Input name="cpf" defaultValue={item?.cpf ?? ""} /></div>
      <div><Label>Observações</Label><Textarea name="notes" defaultValue={item?.notes ?? ""} /></div>
      <PIMFormFooter loading={upsert.isPending} onCancel={onDone} />
    </form>
  );
}

/* ============ CONTATO DE EMERGÊNCIA ============ */
function EmergencyForm({ item, onDone, uid }: { item: Partial<EmergencyContact> | null; onDone: () => void; uid: string }) {
  const upsert = usePIMUpsert("employee_emergency_contacts", uid);
  const [isPrimary, setIsPrimary] = useState(item?.is_primary ?? false);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = fd<Partial<EmergencyContact>>(e);
    upsert.mutate({ ...v, is_primary: isPrimary, id: item?.id }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Nome</Label><Input name="full_name" required defaultValue={item?.full_name ?? ""} /></div>
        <div><Label>Relação</Label><Input name="relationship" required defaultValue={item?.relationship ?? ""} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Telefone principal</Label><Input name="phone_primary" required defaultValue={item?.phone_primary ?? ""} /></div>
        <div><Label>Telefone secundário</Label><Input name="phone_secondary" defaultValue={item?.phone_secondary ?? ""} /></div>
      </div>
      <div><Label>Email</Label><Input type="email" name="email" defaultValue={item?.email ?? ""} /></div>
      <div><Label>Endereço</Label><Textarea name="address" defaultValue={item?.address ?? ""} /></div>
      <div className="flex items-center gap-2">
        <Switch checked={isPrimary} onCheckedChange={setIsPrimary} id="ec-primary" />
        <Label htmlFor="ec-primary">Contato principal</Label>
      </div>
      <PIMFormFooter loading={upsert.isPending} onCancel={onDone} />
    </form>
  );
}

/* ============ ENDEREÇO ============ */
function AddressForm({ item, onDone, uid }: { item: Partial<Address> | null; onDone: () => void; uid: string }) {
  const upsert = usePIMUpsert("employee_addresses", uid);
  const [isPrimary, setIsPrimary] = useState(item?.is_primary ?? false);
  const [addressType, setAddressType] = useState<string>(item?.address_type ?? "residential");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = fd<Partial<Address>>(e);
    upsert.mutate({ ...v, address_type: addressType, is_primary: isPrimary, id: item?.id }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Tipo</Label>
          <NativeSelect options={ADDRESS_TYPE_OPTIONS} value={addressType} onValueChange={setAddressType} />
        </div>
        <div><Label>País</Label><Input name="country" defaultValue={item?.country ?? "BR"} required /></div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2"><Label>Rua</Label><Input name="street" required defaultValue={item?.street ?? ""} /></div>
        <div><Label>Número</Label><Input name="number" defaultValue={item?.number ?? ""} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Complemento</Label><Input name="complement" defaultValue={item?.complement ?? ""} /></div>
        <div><Label>Bairro</Label><Input name="neighborhood" defaultValue={item?.neighborhood ?? ""} /></div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div><Label>Cidade</Label><Input name="city" required defaultValue={item?.city ?? ""} /></div>
        <div><Label>Estado (UF)</Label><Input name="state" defaultValue={item?.state ?? ""} /></div>
        <div><Label>CEP</Label><Input name="postal_code" defaultValue={item?.postal_code ?? ""} /></div>
      </div>
      <div className="flex items-center gap-2">
        <Switch checked={isPrimary} onCheckedChange={setIsPrimary} id="addr-primary" />
        <Label htmlFor="addr-primary">Endereço principal</Label>
      </div>
      <PIMFormFooter loading={upsert.isPending} onCancel={onDone} />
    </form>
  );
}

/* ============ DOCUMENTOS ============ */
function DocumentForm({ item, onDone, uid }: { item: Partial<EmployeeDocument> | null; onDone: () => void; uid: string }) {
  const upsert = usePIMUpsert("employee_documents", uid);
  const [docType, setDocType] = useState<string>(item?.doc_type ?? "RG");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = fd<Partial<EmployeeDocument>>(e);
    upsert.mutate({ ...v, doc_type: docType, id: item?.id }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Tipo</Label>
          <NativeSelect options={DOC_TYPE_OPTIONS} value={docType} onValueChange={setDocType} />
        </div>
        <div><Label>Número</Label><Input name="doc_number" required defaultValue={item?.doc_number ?? ""} /></div>
      </div>
      <div><Label>Órgão emissor</Label><Input name="issuing_authority" defaultValue={item?.issuing_authority ?? ""} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Data de emissão</Label><Input type="date" name="issue_date" defaultValue={item?.issue_date ?? ""} /></div>
        <div><Label>Validade</Label><Input type="date" name="expiry_date" defaultValue={item?.expiry_date ?? ""} /></div>
      </div>
      <div><Label>Observações</Label><Textarea name="notes" defaultValue={item?.notes ?? ""} /></div>
      <PIMFormFooter loading={upsert.isPending} onCancel={onDone} />
    </form>
  );
}

/* ============ EXPERIÊNCIA ============ */
function ExperienceForm({ item, onDone, uid }: { item: Partial<WorkExperience> | null; onDone: () => void; uid: string }) {
  const upsert = usePIMUpsert("employee_work_experience", uid);
  const [isCurrent, setIsCurrent] = useState(item?.is_current ?? false);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = fd<Partial<WorkExperience>>(e);
    upsert.mutate({ ...v, is_current: isCurrent, end_date: isCurrent ? null : v.end_date, id: item?.id }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div><Label>Empresa</Label><Input name="company" required defaultValue={item?.company ?? ""} /></div>
      <div><Label>Cargo</Label><Input name="job_title" required defaultValue={item?.job_title ?? ""} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Início</Label><Input type="date" name="start_date" required defaultValue={item?.start_date ?? ""} /></div>
        <div><Label>Fim</Label><Input type="date" name="end_date" defaultValue={item?.end_date ?? ""} disabled={isCurrent} /></div>
      </div>
      <div className="flex items-center gap-2">
        <Switch checked={isCurrent} onCheckedChange={setIsCurrent} id="exp-current" />
        <Label htmlFor="exp-current">Emprego atual</Label>
      </div>
      <div><Label>Descrição</Label><Textarea name="description" defaultValue={item?.description ?? ""} /></div>
      <PIMFormFooter loading={upsert.isPending} onCancel={onDone} />
    </form>
  );
}

/* ============ FORMAÇÃO ============ */
function EducationForm({ item, onDone, uid }: { item: Partial<Education> | null; onDone: () => void; uid: string }) {
  const upsert = usePIMUpsert("employee_education", uid);
  const [completed, setCompleted] = useState(item?.is_completed ?? true);
  const [degreeLevel, setDegreeLevel] = useState<string>(item?.degree_level ?? "graduacao");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = fd<Partial<Education> & { start_year?: string; end_year?: string }>(e);
    upsert.mutate({
      ...v,
      degree_level: degreeLevel,
      start_year: v.start_year ? Number(v.start_year) : null,
      end_year: v.end_year ? Number(v.end_year) : null,
      is_completed: completed,
      id: item?.id,
    }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div><Label>Instituição</Label><Input name="institution" required defaultValue={item?.institution ?? ""} /></div>
      <div><Label>Curso</Label><Input name="course" required defaultValue={item?.course ?? ""} /></div>
      <div className="grid grid-cols-3 gap-3">
        <div><Label>Nível</Label>
          <NativeSelect options={DEGREE_OPTIONS} value={degreeLevel} onValueChange={setDegreeLevel} />
        </div>
        <div><Label>Ano início</Label><Input type="number" min={1950} max={2100} name="start_year" defaultValue={item?.start_year ?? ""} /></div>
        <div><Label>Ano fim</Label><Input type="number" min={1950} max={2100} name="end_year" defaultValue={item?.end_year ?? ""} /></div>
      </div>
      <div className="flex items-center gap-2">
        <Switch checked={completed} onCheckedChange={setCompleted} id="edu-comp" />
        <Label htmlFor="edu-comp">Concluído</Label>
      </div>
      <PIMFormFooter loading={upsert.isPending} onCancel={onDone} />
    </form>
  );
}

/* ============ HABILIDADES ============ */
function SkillForm({ item, onDone, uid }: { item: Partial<EmployeeSkill> | null; onDone: () => void; uid: string }) {
  const upsert = usePIMUpsert("employee_skills", uid);
  const catalog = useSkillsCatalog();
  const [skillId, setSkillId] = useState<string>(item?.skill_id ?? "");
  const [level, setLevel] = useState<string>(String(item?.proficiency_level ?? 3));
  const skillOptions: NativeSelectOption[] = useMemo(
    () => (catalog.data ?? []).map((s) => ({ value: s.id, label: s.category ? `${s.category} · ${s.name}` : s.name })),
    [catalog.data],
  );
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = fd<{ years_of_experience?: string }>(e);
    if (!skillId) return;
    upsert.mutate({
      skill_id: skillId,
      proficiency_level: Number(level),
      years_of_experience: v.years_of_experience ? Number(v.years_of_experience) : null,
      id: item?.id,
    }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div><Label>Habilidade</Label>
        <NativeSelect options={skillOptions} placeholder="Selecione" value={skillId} onValueChange={setSkillId} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Nível (1-5)</Label>
          <NativeSelect options={PROFICIENCY_OPTIONS} value={level} onValueChange={setLevel} />
        </div>
        <div><Label>Anos de experiência</Label><Input type="number" step="0.5" min="0" name="years_of_experience" defaultValue={item?.years_of_experience ?? ""} /></div>
      </div>
      <PIMFormFooter loading={upsert.isPending} onCancel={onDone} />
    </form>
  );
}

/* ============ IDIOMAS ============ */
function LanguageForm({ item, onDone, uid }: { item: Partial<EmployeeLanguage> | null; onDone: () => void; uid: string }) {
  const upsert = usePIMUpsert("employee_languages", uid);
  const catalog = useLanguagesCatalog();
  const [isNative, setIsNative] = useState(item?.is_native ?? false);
  const [languageId, setLanguageId] = useState<string>(item?.language_id ?? "");
  const [reading, setReading] = useState<string>(item?.reading_level ?? "intermediario");
  const [writing, setWriting] = useState<string>(item?.writing_level ?? "intermediario");
  const [speaking, setSpeaking] = useState<string>(item?.speaking_level ?? "intermediario");
  const langOptions: NativeSelectOption[] = useMemo(
    () => (catalog.data ?? []).map((l) => ({ value: l.id, label: l.name })),
    [catalog.data],
  );
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!languageId) return;
    upsert.mutate({
      language_id: languageId,
      reading_level: reading, writing_level: writing, speaking_level: speaking,
      is_native: isNative, id: item?.id,
    }, { onSuccess: onDone });
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div><Label>Idioma</Label>
        <NativeSelect options={langOptions} placeholder="Selecione" value={languageId} onValueChange={setLanguageId} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div><Label>Leitura</Label><NativeSelect options={LANG_LEVELS} value={reading} onValueChange={setReading} /></div>
        <div><Label>Escrita</Label><NativeSelect options={LANG_LEVELS} value={writing} onValueChange={setWriting} /></div>
        <div><Label>Fala</Label><NativeSelect options={LANG_LEVELS} value={speaking} onValueChange={setSpeaking} /></div>
      </div>
      <div className="flex items-center gap-2">
        <Switch checked={isNative} onCheckedChange={setIsNative} id="lang-native" />
        <Label htmlFor="lang-native">Idioma nativo</Label>
      </div>
      <PIMFormFooter loading={upsert.isPending} onCancel={onDone} />
    </form>
  );
}

/* ============ PAGE ============ */
export default function MeuPerfil() {
  const { user } = useAuth();
  const uid = user?.id;

  const deps = useDependents(uid);
  const emerg = useEmergencyContacts(uid);
  const addrs = useAddresses(uid);
  const docs = useEmployeeDocuments(uid);
  const exps = useWorkExperience(uid);
  const edus = useEducation(uid);
  const skills = useEmployeeSkills(uid);
  const langs = useEmployeeLanguages(uid);

  const delDep = usePIMDelete("employee_dependents", uid);
  const delEmerg = usePIMDelete("employee_emergency_contacts", uid);
  const delAddr = usePIMDelete("employee_addresses", uid);
  const delDoc = usePIMDelete("employee_documents", uid);
  const delExp = usePIMDelete("employee_work_experience", uid);
  const delEdu = usePIMDelete("employee_education", uid);
  const delSkill = usePIMDelete("employee_skills", uid);
  const delLang = usePIMDelete("employee_languages", uid);

  const langLabel = useMemo(() => Object.fromEntries(LANG_LEVELS.map((l) => [l.value, l.label])), []);

  if (!uid) return null;

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Meu Perfil</h1>
          <p className="text-muted-foreground">Gerencie suas informações pessoais completas.</p>
        </div>

        <Tabs defaultValue="dependents" className="space-y-6">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="dependents">Dependentes</TabsTrigger>
            <TabsTrigger value="emergency">Emergência</TabsTrigger>
            <TabsTrigger value="addresses">Endereços</TabsTrigger>
            <TabsTrigger value="documents">Documentos</TabsTrigger>
            <TabsTrigger value="experience">Experiência</TabsTrigger>
            <TabsTrigger value="education">Formação</TabsTrigger>
            <TabsTrigger value="skills">Habilidades</TabsTrigger>
            <TabsTrigger value="languages">Idiomas</TabsTrigger>
          </TabsList>

          <TabsContent value="dependents">
            <PIMSection<Dependent>
              title="Dependentes"
              description="Filhos, cônjuge e outros dependentes."
              items={deps.data} isLoading={deps.isLoading}
              onDelete={(id) => delDep.mutateAsync(id)}
              renderItem={(d) => (
                <div>
                  <p className="font-medium">{d.full_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {d.relationship}{d.birth_date ? ` · nasc. ${d.birth_date}` : ""}
                  </p>
                </div>
              )}
              renderForm={(item, onDone) => <DependentForm item={item as Dependent | null} onDone={onDone} uid={uid} />}
            />
          </TabsContent>

          <TabsContent value="emergency">
            <PIMSection<EmergencyContact>
              title="Contatos de Emergência"
              items={emerg.data} isLoading={emerg.isLoading}
              onDelete={(id) => delEmerg.mutateAsync(id)}
              renderItem={(c) => (
                <div>
                  <p className="font-medium flex items-center gap-2">
                    {c.full_name}
                    {c.is_primary && <Badge variant="secondary">Principal</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground">{c.relationship} · {c.phone_primary}</p>
                </div>
              )}
              renderForm={(item, onDone) => <EmergencyForm item={item as EmergencyContact | null} onDone={onDone} uid={uid} />}
            />
          </TabsContent>

          <TabsContent value="addresses">
            <PIMSection<Address>
              title="Endereços"
              items={addrs.data} isLoading={addrs.isLoading}
              onDelete={(id) => delAddr.mutateAsync(id)}
              renderItem={(a) => (
                <div>
                  <p className="font-medium flex items-center gap-2">
                    {a.street}{a.number ? `, ${a.number}` : ""}
                    {a.is_primary && <Badge variant="secondary">Principal</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground">{a.city}{a.state ? `/${a.state}` : ""} · {a.address_type}</p>
                </div>
              )}
              renderForm={(item, onDone) => <AddressForm item={item as Address | null} onDone={onDone} uid={uid} />}
            />
          </TabsContent>

          <TabsContent value="documents">
            <PIMSection<EmployeeDocument>
              title="Documentos Pessoais"
              items={docs.data} isLoading={docs.isLoading}
              onDelete={(id) => delDoc.mutateAsync(id)}
              renderItem={(d) => (
                <div>
                  <p className="font-medium">{d.doc_type} — {d.doc_number}</p>
                  <p className="text-xs text-muted-foreground">
                    {d.issuing_authority ?? "—"}{d.expiry_date ? ` · válido até ${d.expiry_date}` : ""}
                  </p>
                </div>
              )}
              renderForm={(item, onDone) => <DocumentForm item={item as EmployeeDocument | null} onDone={onDone} uid={uid} />}
            />
          </TabsContent>

          <TabsContent value="experience">
            <PIMSection<WorkExperience>
              title="Experiência Profissional"
              items={exps.data} isLoading={exps.isLoading}
              onDelete={(id) => delExp.mutateAsync(id)}
              renderItem={(x) => (
                <div>
                  <p className="font-medium">{x.job_title} · {x.company}</p>
                  <p className="text-xs text-muted-foreground">
                    {x.start_date} — {x.is_current ? "Atual" : (x.end_date ?? "—")}
                  </p>
                </div>
              )}
              renderForm={(item, onDone) => <ExperienceForm item={item as WorkExperience | null} onDone={onDone} uid={uid} />}
            />
          </TabsContent>

          <TabsContent value="education">
            <PIMSection<Education>
              title="Formação Acadêmica"
              items={edus.data} isLoading={edus.isLoading}
              onDelete={(id) => delEdu.mutateAsync(id)}
              renderItem={(e) => (
                <div>
                  <p className="font-medium">{e.course} · {e.institution}</p>
                  <p className="text-xs text-muted-foreground">
                    {e.degree_level}{e.end_year ? ` · ${e.end_year}` : ""} {e.is_completed ? "" : "· em andamento"}
                  </p>
                </div>
              )}
              renderForm={(item, onDone) => <EducationForm item={item as Education | null} onDone={onDone} uid={uid} />}
            />
          </TabsContent>

          <TabsContent value="skills">
            <PIMSection<EmployeeSkill>
              title="Habilidades"
              items={skills.data} isLoading={skills.isLoading}
              onDelete={(id) => delSkill.mutateAsync(id)}
              renderItem={(s) => (
                <div>
                  <p className="font-medium">{s.skill?.name ?? "—"}</p>
                  <p className="text-xs text-muted-foreground">
                    Nível {s.proficiency_level}/5{s.years_of_experience ? ` · ${s.years_of_experience} anos` : ""}
                  </p>
                </div>
              )}
              renderForm={(item, onDone) => <SkillForm item={item as EmployeeSkill | null} onDone={onDone} uid={uid} />}
            />
          </TabsContent>

          <TabsContent value="languages">
            <PIMSection<EmployeeLanguage>
              title="Idiomas"
              items={langs.data} isLoading={langs.isLoading}
              onDelete={(id) => delLang.mutateAsync(id)}
              renderItem={(l) => (
                <div>
                  <p className="font-medium flex items-center gap-2">
                    {l.language?.name ?? "—"}
                    {l.is_native && <Badge variant="secondary">Nativo</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Leitura {langLabel[l.reading_level]} · Escrita {langLabel[l.writing_level]} · Fala {langLabel[l.speaking_level]}
                  </p>
                </div>
              )}
              renderForm={(item, onDone) => <LanguageForm item={item as EmployeeLanguage | null} onDone={onDone} uid={uid} />}
            />
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
