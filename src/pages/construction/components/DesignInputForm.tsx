import type { ReactNode } from "react";
import { AREA_TYPES, BUILDING_KINDS, COMPASS_DIRECTIONS, CONCRETE_GRADES, ELEVATION_STYLES, EXPOSURE_CONDITIONS, GROUND_FLOOR_USES, MAXIMUM_UPPER_FLOORS, PLANNING_AUTHORITIES, SEISMIC_ZONES, SOIL_TYPES, STEEL_GRADES } from "../types/constructionEnums";
import type { ConcreteGrade } from "../types/constructionEnums";
import type { ConstructionInput } from "../types/construction.types";
import {
  AREA_TYPE_LABELS, BUILDING_KIND_LABELS, COMPASS_LABELS, CONCRETE_GRADE_AUTO, ELEVATION_STYLE_LABELS, EXPOSURE_LABELS, GROUND_FLOOR_USE_LABELS, PLANNING_AUTHORITY_LABELS, SEISMIC_ZONE_LABELS, SOIL_LABELS, STEEL_GRADE_LABELS, TAMIL_NADU_DISTRICTS,
} from "../types/constructionLabels";
import { Field, NumberInput, SectionCard, SelectInput, inputClass } from "./constructionControls";

const pairs = <Value extends string,>(values: readonly Value[], labels: Record<Value, string>): (readonly [Value, string])[] => values.map((value) => [value, labels[value]] as const);
const Row = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-2 gap-3">{children}</div>;

/** The design the person types. Every change runs the live check on the right. Tamil Nadu only today. */
export const DesignInputForm = ({ input, onChange, disabled = false }: { input: ConstructionInput; onChange: (next: ConstructionInput) => void; disabled?: boolean }) => {
  const setLocation = (patch: Partial<ConstructionInput["location"]>) => onChange({ ...input, location: { ...input.location, ...patch } });
  const setPlot = (patch: Partial<ConstructionInput["plot"]>) => onChange({ ...input, plot: { ...input.plot, ...patch } });
  const setBuilding = (patch: Partial<ConstructionInput["building"]>) => onChange({ ...input, building: { ...input.building, ...patch } });
  const setStructure = (patch: Partial<ConstructionInput["structure"]>) => onChange({ ...input, structure: { ...input.structure, ...patch } });
  const squareMetres = Math.round(input.plot.widthMetres * input.plot.depthMetres * 100) / 100;

  return (
    <div className="space-y-3">
      <SectionCard title="Site" subtitle="Tamil Nadu only for now.">
        <div className="grid gap-3">
          <Row>
            <Field label="City"><input className={inputClass} value={input.location.city} disabled={disabled} onChange={(event) => setLocation({ city: event.target.value })} /></Field>
            <Field label="District"><SelectInput value={input.location.district} options={TAMIL_NADU_DISTRICTS.map((district) => [district, district] as const)} onChange={(district) => setLocation({ district })} disabled={disabled} /></Field>
          </Row>
          <Field label="Planning authority"><SelectInput value={input.location.planningAuthority} options={pairs(PLANNING_AUTHORITIES, PLANNING_AUTHORITY_LABELS)} onChange={(planningAuthority) => setLocation({ planningAuthority })} disabled={disabled} /></Field>
        </div>
      </SectionCard>

      <SectionCard title="Plot" subtitle={`Rectangular plot · ${squareMetres} m² = ${Math.round(squareMetres * 10.7639).toLocaleString("en-IN")} sq ft (× 10.7639)`}>
        <div className="grid gap-3">
          <Row>
            <Field label="Width along road (m)"><NumberInput value={input.plot.widthMetres} min={3} max={200} step={0.1} onChange={(widthMetres) => setPlot({ widthMetres })} disabled={disabled} /></Field>
            <Field label="Depth from road (m)"><NumberInput value={input.plot.depthMetres} min={3} max={200} step={0.1} onChange={(depthMetres) => setPlot({ depthMetres })} disabled={disabled} /></Field>
          </Row>
          <Row>
            <Field label="Road width (m)"><NumberInput value={input.plot.roadWidthMetres} min={1} max={60} step={0.1} onChange={(roadWidthMetres) => setPlot({ roadWidthMetres })} disabled={disabled} /></Field>
            <Field label="Plot faces"><SelectInput value={input.plot.frontFacing} options={pairs(COMPASS_DIRECTIONS, COMPASS_LABELS)} onChange={(frontFacing) => setPlot({ frontFacing })} disabled={disabled} /></Field>
          </Row>
          <Field label="Area type" hint="Continuous building and EWS areas must be declared by the local body (Rule 30). Ask for it in writing."><SelectInput value={input.plot.areaType} options={pairs(AREA_TYPES, AREA_TYPE_LABELS)} onChange={(areaType) => setPlot({ areaType })} disabled={disabled} /></Field>
        </div>
      </SectionCard>

      <SectionCard title="Building">
        <div className="grid gap-3">
          <Row>
            <Field label="Kind"><SelectInput value={input.building.kind} options={pairs(BUILDING_KINDS, BUILDING_KIND_LABELS)} onChange={(kind) => setBuilding({ kind })} disabled={disabled} /></Field>
            <Field label="Ground level"><SelectInput value={input.building.groundFloorUse} options={pairs(GROUND_FLOOR_USES, GROUND_FLOOR_USE_LABELS)} onChange={(groundFloorUse) => setBuilding({ groundFloorUse })} disabled={disabled} /></Field>
          </Row>
          <Row>
            <Field label="Floors above ground" hint={`G + n (0 to ${MAXIMUM_UPPER_FLOORS})`}><NumberInput value={input.building.upperFloors} min={0} max={MAXIMUM_UPPER_FLOORS} onChange={(upperFloors) => setBuilding({ upperFloors: Math.round(upperFloors) })} disabled={disabled} /></Field>
            <Field label="Floor height (m)"><NumberInput value={input.building.floorHeightMetres} min={2.7} max={4.5} step={0.05} onChange={(floorHeightMetres) => setBuilding({ floorHeightMetres })} disabled={disabled} /></Field>
          </Row>
          <Row>
            <Field label="Plinth height (m)"><NumberInput value={input.building.plinthHeightMetres} min={0} max={1.5} step={0.05} onChange={(plinthHeightMetres) => setBuilding({ plinthHeightMetres })} disabled={disabled} /></Field>
            <Field label="Parapet (m)"><NumberInput value={input.building.parapetHeightMetres} min={0} max={2} step={0.05} onChange={(parapetHeightMetres) => setBuilding({ parapetHeightMetres })} disabled={disabled} /></Field>
          </Row>
          <Row>
            <Field label="Dwelling units"><NumberInput value={input.building.dwellingUnits} min={1} max={12} onChange={(dwellingUnits) => setBuilding({ dwellingUnits: Math.round(dwellingUnits) })} disabled={disabled} /></Field>
            <Field label="Bedrooms per unit"><NumberInput value={input.building.bedroomsPerUnit} min={1} max={6} onChange={(bedroomsPerUnit) => setBuilding({ bedroomsPerUnit: Math.round(bedroomsPerUnit) })} disabled={disabled} /></Field>
          </Row>
          <Field label="Elevation style"><SelectInput value={input.building.elevationStyle} options={pairs(ELEVATION_STYLES, ELEVATION_STYLE_LABELS)} onChange={(elevationStyle) => setBuilding({ elevationStyle })} disabled={disabled} /></Field>
        </div>
      </SectionCard>

      <SectionCard title="Structure and site conditions" subtitle="Values an engineer should confirm: soil report, wind and seismic zone for the exact site.">
        <div className="grid gap-3">
          <Row>
            <Field label="Column grid (m)"><NumberInput value={input.structure.targetGridMetres} min={2.5} max={6} step={0.1} onChange={(targetGridMetres) => setStructure({ targetGridMetres })} disabled={disabled} /></Field>
            <Field label="Exposure (IS 456)"><SelectInput value={input.structure.exposure} options={pairs(EXPOSURE_CONDITIONS, EXPOSURE_LABELS)} onChange={(exposure) => setStructure({ exposure })} disabled={disabled} /></Field>
          </Row>
          <Row>
            <Field label="Soil"><SelectInput value={input.structure.soilType} options={pairs(SOIL_TYPES, SOIL_LABELS)} onChange={(soilType) => setStructure({ soilType })} disabled={disabled} /></Field>
            <Field label="Bearing capacity (kN/m²)"><NumberInput value={input.structure.soilBearingCapacityKnPerSquareMetre} min={50} max={600} step={5} onChange={(soilBearingCapacityKnPerSquareMetre) => setStructure({ soilBearingCapacityKnPerSquareMetre })} disabled={disabled} /></Field>
          </Row>
          <Row>
            <Field label="Seismic zone (IS 1893)"><SelectInput value={input.structure.seismicZone} options={pairs(SEISMIC_ZONES, SEISMIC_ZONE_LABELS)} onChange={(seismicZone) => setStructure({ seismicZone })} disabled={disabled} /></Field>
            <Field label="Basic wind speed (m/s)"><NumberInput value={input.structure.basicWindSpeedMetresPerSecond} min={33} max={55} step={1} onChange={(basicWindSpeedMetresPerSecond) => setStructure({ basicWindSpeedMetresPerSecond })} disabled={disabled} /></Field>
          </Row>
          <Row>
            <Field label="Concrete grade" hint="Automatic = lowest grade IS 456 allows."><SelectInput<string> value={input.structure.concreteGrade ?? CONCRETE_GRADE_AUTO} options={[[CONCRETE_GRADE_AUTO, "Automatic"], ...CONCRETE_GRADES.map((grade) => [grade, grade] as const)]} onChange={(grade) => setStructure({ concreteGrade: grade === CONCRETE_GRADE_AUTO ? null : (grade as ConcreteGrade) })} disabled={disabled} /></Field>
            <Field label="Steel"><SelectInput value={input.structure.steelGrade} options={pairs(STEEL_GRADES, STEEL_GRADE_LABELS)} onChange={(steelGrade) => setStructure({ steelGrade })} disabled={disabled} /></Field>
          </Row>
        </div>
      </SectionCard>
    </div>
  );
};
