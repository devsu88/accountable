import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useOrganizations, useSaveRecord } from "../../api/hooks";
import { useMeta } from "../../api/meta";
import type { Contact, ContactStatus } from "../../api/types";
import { showServerError, textOrNull } from "../../lib/forms";
import { Combobox } from "../ui/Combobox";
import { Field } from "../ui/Field";
import { useToast } from "../ui/Toast";
import { FormDialog } from "./FormDialog";
import styles from "./Forms.module.css";

export const contactSchema = z.object({
  name: z.string().trim().min(1, "Enter a name"),
  email: z
    .string()
    .trim()
    .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email address"),
  phone: z.string(),
  job_title: z.string(),
  organization_id: z.number().nullable(),
  status: z.enum(["lead", "qualified", "customer"]),
});
type Values = z.infer<typeof contactSchema>;
const FIELDS = ["name", "email", "phone", "job_title", "organization_id", "status"];
const STATUS_LABELS: Record<ContactStatus, string> = { lead: "Lead", qualified: "Qualified", customer: "Customer" };

interface Props {
  contact?: Contact;
  defaults?: Partial<Pick<Contact, "organization_id" | "status">>;
  onClose: () => void;
  onSaved?: (contact: Contact) => void;
}

export function ContactForm({ contact, defaults, onClose, onSaved }: Props) {
  const toast = useToast();
  const meta = useMeta();
  const save = useSaveRecord<Contact>("contact");
  const { data: organizations = [] } = useOrganizations();
  const { register, control, handleSubmit, setError, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
    defaultValues: {
      name: contact?.name ?? "",
      email: contact?.email ?? "",
      phone: contact?.phone ?? "",
      job_title: contact?.job_title ?? "",
      organization_id: contact?.organization_id ?? defaults?.organization_id ?? null,
      status: contact?.status ?? defaults?.status ?? "lead",
    },
  });

  const submit = handleSubmit((values) =>
    save.mutate(
      {
        id: contact?.id,
        values: {
          name: values.name,
          email: textOrNull(values.email),
          phone: textOrNull(values.phone),
          job_title: textOrNull(values.job_title),
          organization_id: values.organization_id,
          status: values.status,
        },
      },
      {
        onSuccess: (saved) => {
          toast.show("Contact saved");
          onClose();
          onSaved?.(saved);
        },
        onError: (error) => showServerError(error, setError, FIELDS, toast.error),
      },
    ),
  );

  return (
    <FormDialog title={contact ? "Edit contact" : "Add contact"} onClose={onClose} onSubmit={submit} saving={save.isPending}>
      <Field label="Name" required error={errors.name?.message}>
        <input {...register("name")} autoComplete="off" />
      </Field>
      <div className={styles.row}>
        <Field label="Email" error={errors.email?.message}>
          <input {...register("email")} type="email" autoComplete="off" />
        </Field>
        <Field label="Phone" error={errors.phone?.message}>
          <input {...register("phone")} autoComplete="off" />
        </Field>
      </div>
      <div className={styles.row}>
        <Field label="Job title" error={errors.job_title?.message}>
          <input {...register("job_title")} autoComplete="off" />
        </Field>
        <Field label="Status" required error={errors.status?.message}>
          <select {...register("status")}>
            {meta.contact_statuses.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Organization" error={errors.organization_id?.message}>
        {(aria) => (
        <Controller
          control={control}
          name="organization_id"
          render={({ field }) => (
            <Combobox
              {...aria}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              options={organizations.map((o) => ({ id: o.id, label: o.name }))}
              placeholder="No organization"
              clearLabel="No organization"
            />
          )}
        />
        )}
      </Field>
    </FormDialog>
  );
}
