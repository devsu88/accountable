import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useOrganizations, useSaveRecord } from "../../api/hooks";
import type { Organization } from "../../api/types";
import { showServerError, textOrNull } from "../../lib/forms";
import { Field } from "../ui/Field";
import { useToast } from "../ui/Toast";
import { FormDialog } from "./FormDialog";

export const organizationSchema = z.object({
  name: z.string().trim().min(1, "Enter a name"),
  website: z.string(),
  industry: z.string(),
  notes: z.string(),
});
type Values = z.infer<typeof organizationSchema>;
const FIELDS = ["name", "website", "industry", "notes"];

interface Props {
  organization?: Organization;
  onClose: () => void;
  onSaved?: (organization: Organization) => void;
}

export function OrganizationForm({ organization, onClose, onSaved }: Props) {
  const toast = useToast();
  const save = useSaveRecord<Organization>("organization");
  const { data: organizations = [] } = useOrganizations();
  const industries = [...new Set(organizations.map((o) => o.industry).filter(Boolean))].sort() as string[];
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(organizationSchema),
    mode: "onTouched",
    defaultValues: {
      name: organization?.name ?? "",
      website: organization?.website ?? "",
      industry: organization?.industry ?? "",
      notes: organization?.notes ?? "",
    },
  });

  const submit = handleSubmit((values) =>
    save.mutate(
      {
        id: organization?.id,
        values: {
          name: values.name,
          website: textOrNull(values.website),
          industry: textOrNull(values.industry),
          notes: textOrNull(values.notes),
        },
      },
      {
        onSuccess: (saved) => {
          toast.show("Organization saved");
          onClose();
          onSaved?.(saved);
        },
        onError: (error) => showServerError(error, setError, FIELDS, toast.error),
      },
    ),
  );

  return (
    <FormDialog
      title={organization ? "Edit organization" : "Add organization"}
      onClose={onClose}
      onSubmit={submit}
      saving={save.isPending}
    >
      <Field label="Name" required error={errors.name?.message}>
        <input {...register("name")} autoComplete="off" />
      </Field>
      <Field label="Website" error={errors.website?.message}>
        <input {...register("website")} placeholder="northwind.example" autoComplete="off" />
      </Field>
      <Field label="Industry" error={errors.industry?.message}>
        <input {...register("industry")} list="industries" autoComplete="off" />
      </Field>
      <datalist id="industries">
        {industries.map((i) => (
          <option key={i} value={i} />
        ))}
      </datalist>
      <Field label="Notes" error={errors.notes?.message}>
        <textarea {...register("notes")} />
      </Field>
    </FormDialog>
  );
}
