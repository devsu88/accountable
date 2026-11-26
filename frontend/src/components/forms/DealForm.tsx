import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch, type DefaultValues } from "react-hook-form";
import { z } from "zod";
import { useContacts, useOrganizations, useSaveRecord } from "../../api/hooks";
import { useMeta, useProbabilities } from "../../api/meta";
import type { Deal, Stage } from "../../api/types";
import { showServerError } from "../../lib/forms";
import { STAGE_NAMES } from "../../lib/rules";
import { Combobox } from "../ui/Combobox";
import { Field } from "../ui/Field";
import { useToast } from "../ui/Toast";
import { FormDialog } from "./FormDialog";
import styles from "./Forms.module.css";

export const dealSchema = z.object({
  name: z.string().trim().min(1, "Enter a name"),
  organization_id: z.number({ error: "Choose an organization" }),
  contact_id: z.number().nullable(),
  stage: z.enum(["new", "qualified", "proposal", "negotiation", "won", "lost"]),
  value: z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter a whole number of dollars, from 0 to 1,000,000,000,000")
    .refine((v) => Number(v) <= 1_000_000_000_000, "Enter a whole number of dollars, from 0 to 1,000,000,000,000"),
  probability: z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter a number from 0 to 100")
    .refine((v) => Number(v) <= 100, "Enter a number from 0 to 100"),
  close_date: z.string(),
});
type Values = z.infer<typeof dealSchema>;
const FIELDS = ["name", "organization_id", "contact_id", "stage", "value", "probability", "close_date"];

export type DealDefaults = Partial<Pick<Deal, "stage" | "organization_id" | "contact_id" | "name">>;

interface Props {
  deal?: Deal;
  defaults?: DealDefaults;
  onClose: () => void;
  onSaved?: (deal: Deal) => void;
}

/** The deal's own values when editing, falling back to the defaults it was opened with. */
function initialValues(
  deal: Deal | undefined,
  defaults: DealDefaults | undefined,
  probabilities: Record<Stage, number>,
): DefaultValues<Values> {
  const start = <K extends keyof DealDefaults>(key: K) => deal?.[key] ?? defaults?.[key];
  const stage = start("stage") ?? "new";
  return {
    name: start("name") ?? "",
    organization_id: start("organization_id"),
    contact_id: start("contact_id") ?? null,
    stage,
    value: String(deal?.value ?? 0),
    probability: String(deal?.probability ?? probabilities[stage]),
    close_date: deal?.close_date ?? "",
  };
}

export function DealForm({ deal, defaults, onClose, onSaved }: Props) {
  const toast = useToast();
  const meta = useMeta();
  const probabilities = useProbabilities();
  const save = useSaveRecord<Deal>("deal");
  const { data: organizations = [] } = useOrganizations();
  const { data: contacts = [] } = useContacts();

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, dirtyFields },
  } = useForm<Values>({
    resolver: zodResolver(dealSchema),
    mode: "onTouched",
    defaultValues: initialValues(deal, defaults, probabilities),
  });
  const organizationId = useWatch({ control, name: "organization_id" });

  // The contact picker lists only the chosen organization's contacts. A deal's existing contact stays
  // listed, since the server allows a contact who has since moved to another organization.
  const contactOptions = contacts
    .filter((c) => c.organization_id === organizationId || c.id === deal?.contact_id)
    .map((c) => ({ id: c.id, label: c.name, hint: c.job_title ?? undefined }));

  const submit = handleSubmit((values) => {
    const all = {
      name: values.name,
      organization_id: values.organization_id,
      contact_id: values.contact_id,
      stage: values.stage,
      value: Number(values.value),
      probability: Number(values.probability),
      close_date: values.close_date || null,
    };
    // When editing, send only what changed. A stage change then gets the usual close-date rule
    // from the server unless a close date was typed in the same save.
    const payload = deal
      ? Object.fromEntries(Object.entries(all).filter(([key]) => dirtyFields[key as keyof Values]))
      : all;
    save.mutate(
      { id: deal?.id, values: payload },
      {
        onSuccess: (saved) => {
          toast.show("Deal saved");
          onClose();
          onSaved?.(saved);
        },
        onError: (error) => showServerError(error, setError, FIELDS, toast.error),
      },
    );
  });

  return (
    <FormDialog title={deal ? "Edit deal" : "Add deal"} onClose={onClose} onSubmit={submit} saving={save.isPending}>
      <Field label="Name" required error={errors.name?.message}>
        <input {...register("name")} autoComplete="off" />
      </Field>
      <div className={styles.row}>
        <Field label="Organization" required error={errors.organization_id?.message}>
          {(aria) => (
            <Controller
              control={control}
              name="organization_id"
              render={({ field }) => (
                <Combobox
                  {...aria}
                  value={field.value ?? null}
                  onChange={(id) => {
                    field.onChange(id ?? undefined);
                    setValue("contact_id", null, { shouldDirty: true });
                  }}
                  onBlur={field.onBlur}
                  options={organizations.map((o) => ({ id: o.id, label: o.name }))}
                  placeholder="Choose an organization"
                />
              )}
            />
          )}
        </Field>
        <Field label="Main contact" error={errors.contact_id?.message}>
          {(aria) => (
            <Controller
              control={control}
              name="contact_id"
              render={({ field }) => (
                <Combobox
                  {...aria}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  options={contactOptions}
                  disabled={organizationId === undefined}
                  placeholder={organizationId === undefined ? "Choose an organization first" : "No main contact"}
                  clearLabel="No main contact"
                />
              )}
            />
          )}
        </Field>
      </div>
      <div className={styles.row}>
        <Field label="Stage" required error={errors.stage?.message}>
          <select
            {...register("stage", {
              onChange: (e) =>
                setValue("probability", String(probabilities[e.target.value as Stage]), { shouldDirty: true }),
            })}
          >
            {meta.stages.map((s) => (
              <option key={s.key} value={s.key}>
                {STAGE_NAMES[s.key]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Probability (%)" required error={errors.probability?.message}>
          <input {...register("probability")} inputMode="numeric" autoComplete="off" />
        </Field>
      </div>
      <div className={styles.row}>
        <Field label="Value (US dollars)" required error={errors.value?.message}>
          <input {...register("value")} inputMode="numeric" autoComplete="off" />
        </Field>
        <Field label="Close date" error={errors.close_date?.message}>
          <input {...register("close_date")} type="date" />
        </Field>
      </div>
    </FormDialog>
  );
}
