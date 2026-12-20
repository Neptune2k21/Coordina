import { Field, FieldLabel } from "@/components/ui/field"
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

/** Name, description, icon and color of a project. */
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
