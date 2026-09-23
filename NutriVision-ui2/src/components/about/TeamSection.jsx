import Container from "../ui/Container";
import team from "../data/team";
import {
  GithubLogoIcon,
  LinkedinLogoIcon,
} from "@phosphor-icons/react";

const TeamSection = () => {
  return (
    <section className="bg-copperwood py-24">

      <Container>

        {/* Heading */}

        <div className="text-center">

          <span className="rounded-full bg-pearl-beige px-5 py-2 text-sm font-medium text-olive-leaf">
            Meet Our Team
          </span>

          <h2 className="mt-6 text-cornsilk">
            The People Behind NutriVision
          </h2>

          <p className="mx-auto mt-5 max-w-3xl text-cornsilk/80">
            A passionate team dedicated to making healthier food choices
            simple with Artificial Intelligence.
          </p>

        </div>

        {/* Team Cards */}

        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">

          {team.map((member) => (

            <div
              key={member.id}
              className="rounded-4xl bg-cornsilk p-6 text-center transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl"
            >

              {/* Avatar */}
              <div className="mx-auto mb-4 relative h-28 w-28">
                <img
                  src={member.image}
                  alt={member.name}
                  className="h-full w-full rounded-full object-cover ring-4 ring-pearl-beige transition-transform duration-300 hover:scale-105"
                />
              </div>

              {/* Name */}
              <h4 className="text-xl font-bold text-black-forest">
                {member.name}
              </h4>

              {/* Role */}
              <p className="mt-2 font-medium text-copperwood">
                {member.role}
              </p>

              {/* Description */}
              <p className="mt-4 text-sm leading-6 text-olive-leaf/70">
                {member.description}
              </p>

              {/* Social Links */}
              <div className="mt-6 flex justify-center gap-4">
                <a
                  href={member.github}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-pearl-beige p-3 transition hover:bg-olive-leaf hover:text-cornsilk"
                >
                  <GithubLogoIcon size={22} weight="fill" />
                </a>
                <a
                  href={member.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-pearl-beige p-3 transition hover:bg-olive-leaf hover:text-cornsilk"
                >
                  <LinkedinLogoIcon size={22} weight="fill" />
                </a>
              </div>
            </div>
          ))}
        </div>

      </Container>

    </section>
  );
};

export default TeamSection;