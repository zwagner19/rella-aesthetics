import Image from "next/image";
import Link from "next/link";
import { ProviderInstagram } from "@/components/team/ProviderInstagram";
import {
  additionalTeamMembers,
  leadershipMember,
  teamRoleGroups,
} from "@/content/team";

type ProviderRailItem = {
  name: string;
  role: string;
  image: string;
};

function buildProviderRail(): readonly ProviderRailItem[] {
  const fromGroups = teamRoleGroups.flatMap((group) =>
    group.members.map((member) => ({
      name: member.name,
      role: member.role,
      image: member.image,
    })),
  );
  const additional = additionalTeamMembers.map((member) => ({
    name: member.name,
    role: member.role,
    image: member.image,
  }));

  const roster = [
    {
      name: leadershipMember.name,
      role: leadershipMember.role,
      image: leadershipMember.image,
    },
    ...fromGroups,
    ...additional,
  ];
  const homepageOrder = [
    "Dr. Zachary Wagner",
    "Warda Harchaoui",
    "Anna Johnson",
    "Devyn Pickett",
    "Marisa Avalos",
    "Michaela",
    "Natalie",
    "Sandra Maldonado",
    "Pia Tiaoqui",
    "Paula",
    "Ayano",
  ];
  const position = new Map(homepageOrder.map((name, index) => [name, index]));
  return roster.toSorted((a, b) =>
    (position.get(a.name) ?? homepageOrder.length) -
    (position.get(b.name) ?? homepageOrder.length),
  );
}

export function HomeProviders() {
  const providers = buildProviderRail();

  return (
    <section
      className="rella-site-reveal bg-ivory py-10 md:py-16"
      aria-labelledby="providers-heading"
    >
      <div className="mx-auto max-w-[1440px] px-6 md:px-8 lg:px-12">
        <div className="mb-8 grid gap-5 lg:grid-cols-[1.05fr_0.95fr] lg:items-end lg:gap-16">
          <div>
            <p className="rella-editorial-eyebrow mb-4">The people behind Rella</p>
            <h2
              id="providers-heading"
              className="max-w-[16ch] text-[clamp(1.85rem,4vw,3.1rem)] font-medium leading-[1.12] tracking-[-0.02em] text-ink"
            >
              A familiar face makes a difference
            </h2>
          </div>
          <p className="max-w-[32rem] text-base font-light leading-relaxed text-silver md:text-lg">
            You&apos;ll see the same thoughtful team from consultation through follow-up — people
            who learn your face and your preferences over time.
          </p>
        </div>

        <div className="rella-provider-rail" role="list" aria-label="Rella team members">
          {providers.map((provider) => (
            <div key={`${provider.name}-${provider.role}`} className="w-[148px] sm:w-[168px]" role="listitem">
              <div className="relative mb-4 aspect-[3/4] overflow-hidden bg-oat">
                <Image
                  src={provider.image}
                  alt=""
                  fill
                  className="object-cover object-top"
                  sizes="168px"
                />
              </div>
              <p className="text-sm font-medium text-ink">{provider.name}</p>
              <p className="mt-1 text-xs font-light uppercase tracking-[0.12em] text-silver">
                {provider.role}
              </p>
              <ProviderInstagram name={provider.name} />
            </div>
          ))}
        </div>

        <div className="mt-8">
          <Link
            href="/team"
            className="text-[0.6875rem] font-bold uppercase tracking-[0.18em] text-ink underline-offset-4 hover:text-rose hover:underline"
          >
            Meet the team
          </Link>
        </div>
      </div>
    </section>
  );
}
