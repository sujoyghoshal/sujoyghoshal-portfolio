/**
 * Seed data — sourced ONLY from Sujoy Ghoshal's resumes (Nov 2026).
 * Safe to re-run: each section is inserted only when its table is empty, so admin edits are never overwritten.
 * Nothing here is invented: no testimonials, no fake team members, no made-up metrics.
 */
import { PrismaClient, SkillCategory } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function once<T>(label: string, count: () => Promise<number>, run: () => Promise<T>) {
  if ((await count()) > 0) return console.log(`• ${label}: already present, skipped`);
  await run();
  console.log(`✓ ${label}`);
}

async function main() {
  // ── Admin (optional): SEED_ADMIN_EMAIL + SEED_ADMIN_PASSWORD
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
  if (adminEmail && process.env.SEED_ADMIN_PASSWORD) {
    await db.user.upsert({
      where: { email: adminEmail },
      update: { role: "ADMIN" },
      create: {
        email: adminEmail,
        name: "Sujoy Ghoshal",
        role: "ADMIN",
        emailVerified: new Date(),
        passwordHash: await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12),
      },
    });
    console.log(`✓ admin ${adminEmail}`);
  }

  // ── Project categories (portfolio filters)
  const categories = [
    { name: "Frontend", slug: "frontend", order: 1 },
    { name: "Backend", slug: "backend", order: 2 },
    { name: "Full Stack", slug: "full-stack", order: 3 },
    { name: "E-commerce", slug: "e-commerce", order: 4 },
    { name: "Other", slug: "other", order: 5 },
  ];
  for (const c of categories) await db.projectCategory.upsert({ where: { slug: c.slug }, update: {}, create: c });
  const cat = Object.fromEntries((await db.projectCategory.findMany()).map((c) => [c.slug, c.id]));

  // ── Projects (from resumes)
  await once("projects", () => db.project.count(), () =>
    db.project.createMany({
      data: [
        {
          slug: "specgpt-ai-5g-spec-assistant",
          coverImage: "/images/projects/specgpt-ai-5g-spec-assistant.png",
          title: "SpecGPT — AI 5G Spec Assistant",
          summary: "A full-stack GenAI RAG app that answers questions about 5G / 3GPP specifications, with source citations.",
          description:
            "SpecGPT is a retrieval-augmented generation (RAG) application for 5G / 3GPP specifications. Specification documents are embedded into a vector database; for each question the best-matching passages are retrieved and sent to an LLM through the Groq API.\n\nThe backend is a set of TypeScript REST APIs backed by a SQL database, and the frontend is a React chat UI that shows source citations alongside each answer. The app is deployed on Railway.",
          solutions:
            "Embedding the specifications into a vector database and sending only the best matches to the LLM keeps answers grounded in the source text, and the chat UI shows citations so every answer can be checked against the spec.",
          categoryId: cat["full-stack"],
          kind: "PERSONAL",
          technologies: ["React.js", "TypeScript", "Node.js", "SQL", "LLMs", "RAG", "Embeddings", "Vector Database", "Groq API", "Railway"],
          featured: true,
          order: 1,
        },
        {
          slug: "shopsite-ecommerce",
          coverImage: "/images/projects/shopsite-ecommerce.png",
          title: "ShopSite — E-Commerce Web Application",
          summary: "A full-stack MERN e-commerce site with catalogue, search, cart, checkout, order history and an admin panel.",
          description:
            "ShopSite is a full-stack MERN e-commerce web application with a product catalogue, search, cart, checkout and order history.\n\nThe REST APIs are built in Node.js / Express.js with JWT authentication and MongoDB schemas, and the responsive React.js UI includes an admin panel. The project is containerised with Docker.",
          categoryId: cat["e-commerce"],
          kind: "PERSONAL",
          technologies: ["React.js", "Node.js", "Express.js", "MongoDB", "JWT", "Docker"],
          featured: true,
          order: 2,
        },
        {
          slug: "car-showroom-management-system",
          coverImage: "/images/projects/car-showroom-management-system.png",
          title: "Car Showroom Management System",
          summary: "A showroom management application built for a real freelance client — inventory, customers, bookings, sales and invoices.",
          description:
            "Built for a freelance client to manage car inventory, customers, bookings, sales and invoices.\n\nThe backend is a layered Spring Boot REST API (Controller–Service–Repository) with validation, exception handling and a normalised MySQL schema. The React.js admin dashboard sits on top of it. The app is containerised with Docker, and a Jenkins CI/CD pipeline builds, tests and deploys on every push.",
          solutions:
            "A layered Controller–Service–Repository architecture with validation and centralised exception handling keeps the business rules testable, and the Docker + Jenkins pipeline means every push is built, tested and deployed automatically.",
          categoryId: cat["full-stack"],
          kind: "CLIENT",
          technologies: ["Java", "Spring Boot", "Spring Data JPA", "MySQL", "React.js", "Docker", "Jenkins"],
          featured: true,
          order: 3,
        },
        {
          slug: "real-time-pizza-tracker",
          coverImage: "/images/projects/real-time-pizza-tracker.png",
          title: "Real-Time Pizza Tracker",
          summary: "A real-time order tracking app built with Node.js, Socket.io and MongoDB.",
          description: "A real-time pizza order tracker built with Node.js, Socket.io and MongoDB.",
          categoryId: cat["backend"],
          kind: "PERSONAL",
          technologies: ["Node.js", "Socket.io", "MongoDB"],
          order: 4,
        },
        {
          slug: "school-management-system",
          coverImage: "/images/projects/school-management-system.png",
          title: "School Management System",
          summary: "A school management system built with Spring Boot and MySQL.",
          description: "A school management system built with Spring Boot and MySQL.",
          categoryId: cat["backend"],
          kind: "PERSONAL",
          technologies: ["Spring Boot", "MySQL"],
          order: 5,
        },
      ],
    }),
  );

  // ── Skills (from resumes). `professional` = used in the Capgemini role.
  const S = SkillCategory;
  const skills: { name: string; category: SkillCategory; professional?: boolean }[] = [
    ...["React.js", "HTML5", "CSS3", "Responsive Design"].map((name) => ({ name, category: S.FRONTEND })),
    ...["Spring Boot", "Spring Data JPA", "Hibernate", "Node.js", "Express.js", "REST APIs", "Microservices", "JWT", "Socket.io"].map((name) => ({ name, category: S.BACKEND })),
    { name: "Java", category: S.LANGUAGES },
    { name: "TypeScript", category: S.LANGUAGES },
    { name: "JavaScript", category: S.LANGUAGES },
    { name: "C", category: S.LANGUAGES, professional: true },
    { name: "C++", category: S.LANGUAGES, professional: true },
    { name: "Bash", category: S.LANGUAGES, professional: true },
    { name: "SQL", category: S.LANGUAGES },
    ...["MySQL", "PostgreSQL", "MongoDB", "Mongoose"].map((name) => ({ name, category: S.DATABASE })),
    { name: "Docker", category: S.CLOUD_DEVOPS },
    { name: "Jenkins", category: S.CLOUD_DEVOPS, professional: true },
    { name: "GitLab CI", category: S.CLOUD_DEVOPS, professional: true },
    { name: "AWS (EC2, S3)", category: S.CLOUD_DEVOPS },
    { name: "Linux", category: S.CLOUD_DEVOPS, professional: true },
    { name: "Maven", category: S.CLOUD_DEVOPS },
    { name: "Railway", category: S.CLOUD_DEVOPS },
    { name: "Git", category: S.TOOLS, professional: true },
    { name: "JUnit", category: S.TOOLS },
    { name: "Mockito", category: S.TOOLS },
    { name: "CUnit", category: S.TOOLS, professional: true },
    { name: "GDB", category: S.TOOLS, professional: true },
    { name: "Postman", category: S.TOOLS },
    { name: "Jira", category: S.TOOLS, professional: true },
    // GenAI (resume: "LLMs, RAG, Embeddings, Vector Database, Groq API")
    ...["LLMs", "Embeddings", "Vector Database", "Groq API", "RAG"].map((name) => ({ name, category: S.AI })),
  ];
  await once("skills", () => db.skill.count(), () =>
    db.skill.createMany({ data: skills.map((s, i) => ({ ...s, professional: s.professional ?? false, order: i })) }),
  );

  // ── Experience
  await once("experience", () => db.experience.count(), () =>
    db.experience.create({
      data: {
        company: "Capgemini",
        role: "Software Engineer",
        logoUrl: "/brand/companies/capgemini.png",
        location: "Gurugram, India",
        startDate: new Date("2025-06-01"),
        summary: "Clients: LG, Nokia, TAS · 5G NR RAN, Layer 2 (PDCP) · Agile/Scrum",
        highlights: [
          "Resolved customer CSRs (Customer Service Requests) raised by LG, Nokia and TAS: reproduced each issue, found the root cause in PDCP code with GDB and log analysis, and delivered the fix to the customer.",
          "Implemented the MBS (Multicast and Broadcast Services) feature in C/C++ on Linux as per 3GPP specifications, wrote CUnit tests, and delivered the feature end to end to the customer.",
          "Implemented internal PDCP layer code changes and enhancements in C/C++, with unit tests and code reviews.",
          "Maintained Jenkins CI/CD pipelines that build the code and run unit tests and coverage checks on every GitLab merge request; debugged and fixed failing merge requests.",
          "Resolved GQA defects tracked in Jira and wrote Bash scripts to automate builds, test runs and log checks.",
        ],
        tech: ["C", "C++", "Linux", "GDB", "CUnit", "Jenkins", "GitLab CI/CD", "Bash", "Jira"],
        order: 0,
      },
    }),
  );

  await once("education", () => db.education.count(), () =>
    db.education.create({
      data: { institution: "Chitkara University", degree: "Bachelor of Engineering (B.E.)", location: "Punjab, India", startYear: 2021, endYear: 2025, grade: "CGPA 8.5 / 10" },
    }),
  );

  await once("certifications", () => db.certification.count(), () =>
    db.certification.createMany({
      data: ["Java Full Stack Development", "AWS Cloud", "Docker", "Cisco Introduction to Cybersecurity", "5G Wireless Standard Design"].map((name, order) => ({
        name,
        issuer: name.startsWith("Cisco") ? "Cisco Networking Academy" : null,
        order,
      })),
    }),
  );

  await once("achievements", () => db.achievement.count(), () =>
    db.achievement.createMany({
      data: [
        "Top 5 team, Capgemini H1 Hackathon (Gurugram)",
        "2nd Position, College Hackathon (Team Lead)",
        "Public speaker at college technical events",
        "Man of the Match, college cricket tournament",
      ].map((title, order) => ({ title, order })),
    }),
  );

  await once("social links", () => db.socialLink.count(), () =>
    db.socialLink.createMany({
      data: [
        { platform: "linkedin", url: "https://linkedin.com/in/sujoyghoshal", order: 1 },
        { platform: "github", url: "https://github.com/sujoyghoshal", order: 2 },
        { platform: "instagram", url: "https://www.instagram.com/sujoyghoshal25/", order: 3 },
      ],
    }),
  );

  // ── Team: only Sujoy. Add the other three members from /admin/team.
  await once("team", () => db.teamMember.count(), () =>
    db.teamMember.create({
      data: {
        name: "Sujoy Ghoshal",
        role: "Founder · Java Full Stack Developer",
        bio: "Software Engineer at Capgemini working on 5G NR RAN (PDCP). Builds end-to-end web applications with Java 17, Spring Boot, React.js and Node.js, and leads the team's client projects.",
        photo: "/images/profile.jpg",
        skills: ["Java", "Spring Boot", "React.js", "Node.js", "TypeScript", "Docker"],
        linkedin: "https://linkedin.com/in/sujoyghoshal",
        github: "https://github.com/sujoyghoshal",
        order: 0,
      },
    }),
  );

  // ── Services. Prices: only the two that appeared on the previous site are set; the rest are "quote on request".
  await once("services", () => db.service.count(), () =>
    db.service.createMany({
      data: [
        {
          slug: "full-stack-web-development",
          title: "Full-Stack Web Development",
          icon: "layers",
          description: "End-to-end web applications — database, APIs, authentication and a polished, responsive UI — built and deployed as one coherent product.",
          technologies: ["React.js", "TypeScript", "Node.js", "Express.js", "Java", "Spring Boot", "PostgreSQL", "MongoDB", "Docker"],
          deliverables: ["Production-ready web app", "Admin panel", "REST API & docs", "Deployment & CI/CD", "Source code handover"],
          timeline: "4 – 10 weeks",
          startingPrice: 25000_00,
        },
        {
          slug: "ai-integration-genai",
          title: "AI Integration & GenAI Apps",
          icon: "brain",
          description: "Add AI to your product: retrieval-augmented (RAG) assistants, document Q&A and chatbots grounded in your own data, with source citations.",
          technologies: ["LLMs", "RAG", "Embeddings", "Vector Database", "Groq API", "React.js", "Node.js", "TypeScript"],
          deliverables: ["Use-case & data review", "RAG pipeline", "Chat UI with citations", "API & deployment"],
          timeline: "2 – 6 weeks",
        },
        {
          slug: "frontend-development",
          title: "Frontend Development",
          icon: "monitor",
          description: "Fast, accessible and responsive interfaces — marketing sites, portfolios and app front-ends that look sharp on every screen.",
          technologies: ["React.js", "TypeScript", "JavaScript", "HTML5", "CSS3"],
          deliverables: ["Responsive UI", "Reusable components", "SEO & performance basics", "Deployment"],
          timeline: "1 – 4 weeks",
          startingPrice: 10000_00,
        },
        {
          slug: "backend-development",
          title: "Backend Development",
          icon: "server",
          description: "Robust server-side systems with clean layered architecture, validation, error handling and tests.",
          technologies: ["Java", "Spring Boot", "Spring Data JPA", "Hibernate", "Node.js", "Express.js", "Microservices"],
          deliverables: ["Service architecture", "Business logic & validation", "Unit tests", "Dockerised deployment"],
          timeline: "2 – 8 weeks",
        },
        {
          slug: "rest-api-development",
          title: "REST API Development",
          icon: "plug",
          description: "Well-designed REST APIs with authentication, versioning, documentation and tests — ready for web and mobile clients.",
          technologies: ["Spring Boot", "Node.js", "Express.js", "JWT", "Postman", "JUnit", "Mockito"],
          deliverables: ["API design", "JWT authentication", "Postman collection / docs", "Automated tests"],
          timeline: "1 – 4 weeks",
        },
        {
          slug: "ecommerce-website-development",
          title: "E-commerce Website Development",
          icon: "shopping-bag",
          description: "Online stores with catalogue, search, cart, checkout, order history, payments and an admin panel to run the business.",
          technologies: ["React.js", "Node.js", "Express.js", "MongoDB", "JWT", "Docker"],
          deliverables: ["Storefront", "Cart & checkout", "Payment gateway integration", "Order management admin"],
          timeline: "4 – 8 weeks",
        },
        {
          slug: "custom-software-development",
          title: "Custom Software Development",
          icon: "cpu",
          description: "Bespoke business software — inventory, bookings, billing, dashboards — shaped around how your team actually works.",
          technologies: ["Java", "Spring Boot", "React.js", "MySQL", "Docker", "Jenkins"],
          deliverables: ["Requirements & workflow mapping", "Custom application", "Role-based access", "Training & handover"],
          timeline: "4 – 12 weeks",
        },
        {
          slug: "database-design",
          title: "Database Design",
          icon: "database",
          description: "Normalised schemas, indexing and query tuning for relational and document databases.",
          technologies: ["PostgreSQL", "MySQL", "MongoDB", "Mongoose", "Hibernate"],
          deliverables: ["ER model & schema", "Migrations", "Indexes & query review", "Backup recommendations"],
          timeline: "1 – 3 weeks",
        },
        {
          slug: "website-optimization",
          title: "Website Optimization",
          icon: "gauge",
          description: "Audits and fixes for performance, Core Web Vitals, accessibility and SEO on existing sites and apps.",
          technologies: ["React.js", "JavaScript", "SQL", "Docker"],
          deliverables: ["Performance audit", "Prioritised fix list", "Implemented improvements", "Before/after report"],
          timeline: "1 – 2 weeks",
        },
        {
          slug: "maintenance-support",
          title: "Maintenance & Support",
          icon: "wrench",
          description: "Bug fixing, dependency updates, monitoring and small enhancements so your product keeps running smoothly.",
          technologies: ["Git", "Jenkins", "Docker", "Linux", "AWS (EC2, S3)"],
          deliverables: ["Bug fixes", "Security & dependency updates", "CI/CD upkeep", "Monthly report"],
          timeline: "Ongoing",
          startingPrice: 1000_00,
          priceNote: "per hour",
        },
      ].map((s, i) => ({ ...s, order: i + 1 })),
    }),
  );
}

main()
  .then(() => db.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
