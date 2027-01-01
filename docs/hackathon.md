# Hackathon: Amplify your Ideas Competition

SpaceDeck is built as an entry to the **Amplify your Ideas Competition**, which AWS runs on
[AWS Builder Center](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae?tab=rules).
This page holds the competition's dates and requirements in our own words. The dates are written here
and nowhere else in the repository. The [PRD](prd.md), which says what SpaceDeck is and does, restates a
few of the requirements; where the two differ, this page and the Terms and Conditions are the reference.

## Dates

All times are Pacific Time (PT), as the competition's Terms and Conditions state them.

| What | When |
|---|---|
| Submission Period opens | December 7, 2026, 5:00 p.m. |
| **Submission Period closes** | **January 15, 2027, 11:59 p.m.** |
| Judging Period | January 16, 2027, 12:00 a.m. to February 12, 2027, 11:59 p.m. |
| Gate 1: AI scoring and human review | Week of January 18 |
| Gate 2: human judging | Week of January 25 |
| Finalist revisions | Week of February 1 |
| Gate 3: final human judging | Week of February 8 |
| Winners announced | Week of February 22 |

The two periods come from the Terms and Conditions. The week-by-week rows come from the competition
page. AWS may delay the announcement while it verifies eligibility.

## Submission checklist

Every item is required. A box is ticked when the item exists and meets its conditions.

- [ ] **Live app.** A web application with an AWS Amplify front end, built on the AWS Amplify free
  tier, live and reachable at a public URL.
  - Where: the production URL on Amplify.
- [ ] **AWS Agent Toolkit.** The toolkit is installed with the AWS Amplify skill, and the skill is used
  to build the application. The competition page asks for proof of both.
  - Where: not decided. See [Open questions](#open-questions).
- [ ] **Code repository.** A public GitHub repository that contains the application code and a README,
  under an OSI-approved open source license.
  - Where: this repository. `LICENSE` is MIT.
- [ ] **Demo video.** A video of the application in use.
  - Under three minutes. Judges are not required to watch past that mark.
  - It mentions the Amplify your Ideas Competition out loud.
  - Its description begins with `#AWSAmplifyCompetition`.
  - It is public on YouTube, Vimeo, Facebook Video or Youku.
  - It shows no third-party trademarks and uses no copyrighted music or other material, unless we have
    permission.
- [ ] **Article.** At least 500 words, published on AWS Builder Center, that includes:
  1. an overview of the build: why it matters and what problem it solves;
  2. a key insight or "aha" moment from the build;
  3. a tip or resource for the builder community;
  4. what we learned and what we would do differently;
  5. the cost of running the application;
  6. the app category;
  7. links to the live application, the code repository and the demo video.
- [ ] **Category tag.** The submission carries the tag of its category. See [Categories](#categories).
- [ ] **Original work.** The application has not been published before.

## Ship gate

Before any scoring, every submission goes through a pass/fail check. To pass, the project must:

- be live on AWS Amplify and reachable at a public URL at the time of evaluation;
- include every submission requirement, including the article, the repository and the video;
- be accessible to both the AI scoring system and the human judges.

A project that is not live and reachable does not advance to judging. The Terms allow no exceptions.

## Categories

| Category | Tag | The competition's example |
|---|---|---|
| Workplace efficiency | `#workplace-efficiency` | A meeting notes summarizer |
| Daily life enhancement | `#daily-life-enhancement` | A meal planner that builds a grocery list |
| Commercial potential | `#commercial-potential` | A booking site for a local service |
| Social good | `#social-good` | A tutoring match app |
| Personal expression | `#personal-expression` | A digital portfolio builder |

A submission enters one category. SpaceDeck's category is stated in [PRD §1](prd.md#1-product-vision).

## Judging

| Gate | Who scores | Result |
|---|---|---|
| Gate 1 | AI and human review | The top 100 by composite score advance |
| Gate 2 | A panel of AWS experts | 50 finalists |
| Finalist revisions | — | Finalists get feedback and one week to revise. The revised submission must still meet every requirement and the app must stay live. Without a revision, the original is judged |
| Gate 3 | A panel of AWS experts | 10 winners: a champion and a runner-up in each category |

All three gates use the same four criteria, at 25% each:

| Criterion | What the judges look for | What it asks of this project |
|---|---|---|
| Technical innovation and originality | How fresh the idea is, and how creatively it uses Amplify and other AWS services | A feature a judge has not seen before, built on the platform's own services |
| Craft and execution | How well the app is built and how reliably it runs at its public URL | A clean, responsive UI; solid error handling; an organized repository; a README that lets someone else run the code |
| Usefulness and impact | How well the app solves a real problem for real people in its category | A named, specific user; the problem shown plainly; evidence that the app makes that user's day faster or easier |
| Creativity and storytelling | How clearly the article and the video explain the idea, the build and what was learned | Both open with the problem, show the app working, and share an honest "aha" moment |

A tie goes to the submission with the higher score in technical innovation and originality.

## Eligibility and entry limits

- An entrant is at least 18 years old and has a builder.aws.com profile.
- Residents of the countries and regions listed in the Terms and Conditions cannot enter. Neither can
  Amazon and AWS employees, their immediate family, or members of their households.
- One entry per person or team. A team has up to five people and receives a single prize.
- AWS verifies eligibility at the finalist stage, against public profiles. It can disqualify an entrant
  at any stage, including after the announcement.
- Entrants keep ownership of their submissions.

## Constraints on how we build

These follow from the requirements above and shape the work from the first commit of application code.

- **The Amplify skill comes first.** The AWS Agent Toolkit and its Amplify skill are installed before
  any application code is written, and the evidence is kept as the work goes: the installation, and
  the skill in use.
- **Cost is reported.** The article states what the app costs to run, so usage and costs are tracked
  from the first deployment.
- **A visitor with no account can use the app.** Human judges and the AI scoring system must both
  reach it. PRD §4.1 covers this with Demo Mode.
- **The app stays live through the Judging Period**, including the week of finalist revisions.
- **The video shows no third-party trademarks.** This limits which data can be on screen while
  recording.

## Prizes

Cash and AWS Promotional Credits for the ten winners; the amounts are on the
[competition page](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae).

## Open questions

- **What counts as proof of the Agent Toolkit.** The Terms require installing the toolkit with the
  Amplify skill and using it. The competition page asks for proof. Neither says what form the proof
  takes.
- **Paid AWS services next to the Amplify free tier.** The PRD uses Amazon Bedrock, which is billed
  separately. The Terms do not prohibit other services, and the innovation criterion names "other AWS
  services". This is our reading: the Terms do not say it expressly.

## Sources

Consulted on 2027-01-01.

- The competition's Terms and Conditions, last updated December 9, 2026, on the Rules tab of the
  competition page. They win wherever the page's summary differs.
- The competition page's summary, for the week-by-week timeline and the wording of the judging
  criteria.
