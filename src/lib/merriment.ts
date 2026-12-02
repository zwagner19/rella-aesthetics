export const merrimentPath = "/merriment-on-main";
export const merrimentScratcherPath = `${merrimentPath}/scratcher`;

export const merrimentChoices = [
  { value: "laser", label: "Laser" },
  { value: "microneedling", label: "Microneedling" },
  { value: "weight-loss", label: "Weight loss" },
  { value: "hydrafacial", label: "HydraFacial" },
] as const;

export type MerrimentChoice = (typeof merrimentChoices)[number]["value"];

export type MerrimentEntry = {
  name: string;
  email: string;
  phone: string;
  choice: MerrimentChoice;
  rules: true;
  marketing: boolean;
};
