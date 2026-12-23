import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  ProjectColorPicker,
  ProjectIconPicker,
} from "@/features/projects/components/project-personalization"
import type { ProjectDetails } from "@/features/projects/project-details"

type ProjectDetailsFieldsProps = {
  idPrefix: string
  value: ProjectDetails
  onChange: (value: ProjectDetails) => void
}

/** Name, key, description, icon and color of a project. */
export function ProjectDetailsFields({
  idPrefix,
  onChange,
  value,
}: ProjectDetailsFieldsProps) {
  const set = (changes: Partial<ProjectDetails>) =>
    onChange({ ...value, ...changes })

  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-name`}>Project name</FieldLabel>
        <Input
          id={`${idPrefix}-name`}
          value={value.name}
          autoComplete="off"
          onChange={(event) => set({ name: event.target.value })}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-key`}>Key</FieldLabel>
        <Input
          id={`${idPrefix}-key`}
          value={value.key}
          autoComplete="off"
          spellCheck={false}
          maxLength={8}
          aria-describedby={`${idPrefix}-key-hint`}
          onChange={(event) =>
            set({ key: event.target.value.toUpperCase().replace(/\s/g, "") })
          }
          className="max-w-32 font-mono"
        />
        <FieldDescription id={`${idPrefix}-key-hint`}>
          {value.key
            ? `Cards are called ${value.key}-1, ${value.key}-2 and so on. Links to them keep working if you change it.`
            : "Two to eight letters or digits, starting with a letter."}
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={`${idPrefix}-description`}>Description</FieldLabel>
        <Textarea
          id={`${idPrefix}-description`}
          value={value.description}
          placeholder="What it is for, in a sentence."
          onChange={(event) => set({ description: event.target.value })}
        />
      </Field>
      <Field>
        <FieldLabel>Color</FieldLabel>
        <ProjectColorPicker
          value={value.color}
          onChange={(color) => set({ color })}
        />
      </Field>
      <Field>
        <FieldLabel>Icon</FieldLabel>
        <ProjectIconPicker
          value={value.icon}
          color={value.color}
          onChange={(icon) => set({ icon })}
        />
      </Field>
    </>
  )
}
