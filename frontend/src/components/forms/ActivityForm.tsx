import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useSaveActivity } from "../../api/hooks";
import { useToday } from "../../api/meta";
import type { ActivityEntry, ActivityType } from "../../api/types";
import { nowForInput } from "../../lib/format";
import { showServerError, toInputDateTime } from "../../lib/forms";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { Segmented } from "../ui/Segmented";
import { useToast } from "../ui/Toast";
import styles from "./Forms.module.css";

/** `today` is the server's date: an activity can't be dated after it. */
export const activitySchema = (today: string) =>
  z.object({
    type: z.enum(["note", "call", "email"]),
    description: z.string().trim().min(1, "Enter a description"),
    happened_at: z
      .string()
      .min(1, "Enter when it happened")
      .refine((v) => v.slice(0, 10) <= today, "The date can't be in the future"),
    follow_up_date: z.string(),
  });
type Values = z.infer<ReturnType<typeof activitySchema>>;
const FIELDS = ["type", "description", "happened_at", "follow_up_date"];

const TYPE_OPTIONS: { value: ActivityType; label: string }[] = [
  { value: "note", label: "Note" },
  { value: "call", label: "Call" },
  { value: "email", label: "Email" },
];

interface Props {
  /** Which record a new activity is logged on. */
  parent?: { contact_id: number } | { deal_id: number };
  activity?: ActivityEntry;
  onDone: () => void;
}

/** Used inline as the "Log activity" box and inside the edit dialog. */
export function ActivityForm({ parent, activity, onDone }: Props) {
  const toast = useToast();
  const today = useToday();
  const save = useSaveActivity();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(activitySchema(today)),
    mode: "onTouched",
    defaultValues: {
      type: activity?.type ?? "note",
      description: activity?.description ?? "",
      happened_at: activity ? toInputDateTime(activity.happened_at) : nowForInput(today),
      follow_up_date: activity?.follow_up_date ?? "",
    },
  });

  const submit = handleSubmit((values) =>
    save.mutate(
      {
        id: activity?.id,
        values: {
          ...(activity ? {} : parent),
          type: values.type,
          description: values.description,
          happened_at: values.happened_at,
          follow_up_date: values.follow_up_date || null,
        },
      },
      {
        onSuccess: () => {
          toast.show(activity ? "Activity saved" : "Activity logged");
          if (!activity)
            reset({ type: values.type, description: "", happened_at: nowForInput(today), follow_up_date: "" });
          onDone();
        },
        onError: (error) => showServerError(error, setError, FIELDS, toast.error),
      },
    ),
  );

  return (
    <form
      onSubmit={submit}
      noValidate
      className={styles.inline}
      aria-label={activity ? "Edit activity" : "Log activity"}
    >
      <Controller
        control={control}
        name="type"
        render={({ field }) => (
          <Segmented label="Type" value={field.value} onChange={field.onChange} options={TYPE_OPTIONS} />
        )}
      />
      <Field label="Description" required error={errors.description?.message}>
        <textarea {...register("description")} rows={2} />
      </Field>
      <div className={styles.row}>
        <Field label="When it happened" required error={errors.happened_at?.message}>
          <input {...register("happened_at")} type="datetime-local" max={nowForInput(today)} />
        </Field>
        <Field label="Follow-up date" error={errors.follow_up_date?.message}>
          <input {...register("follow_up_date")} type="date" />
        </Field>
      </div>
      <div className={styles.inlineActions}>
        {activity && (
          <Button variant="secondary" onClick={onDone}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={save.isPending}>
          {activity ? "Save" : "Log activity"}
        </Button>
      </div>
    </form>
  );
}
