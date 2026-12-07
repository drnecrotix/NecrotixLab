import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { maxHomepagePartners } from '@/lib/home-about';
import { normalizeHomepageContent } from '@/lib/homepage-content';
import { MediaPicker } from '@/components/admin/MediaPicker';
import { HomepageAdminTabs } from '@/components/admin/HomepageAdminTabs';
import { ProfileSocialLinksEditor } from '@/components/admin/ProfileSocialLinksEditor';
import { updateHomepage } from './actions';

const input = 'mt-2 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm outline-none focus:border-white/30';
const section = 'rounded-2xl border border-white/10 bg-white/[0.025] p-6';

function Heading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
    return <div className="mb-6 border-b border-white/10 pb-5"><p className="font-mono text-[9px] uppercase tracking-[0.22em] text-cyan-400/70">{eyebrow}</p><h3 className="mt-2 text-xl font-semibold">{title}</h3><p className="mt-2 max-w-2xl text-xs leading-5 text-white/35">{description}</p></div>;
}

export default async function HomepageAdminPage() {
    const [settings, projectOptions] = await Promise.all([
        prisma.siteSettings.findUnique({ where: { id: 'default' } }),
        prisma.project.findMany({
            where: { status: { in: ['COMPLETED', 'ONGOING'] }, OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }] },
            orderBy: { updatedAt: 'desc' },
            select: { slug: true, title: true },
        }).catch(() => []),
    ]);
    const content = normalizeHomepageContent(settings?.homepageContent);

    return (
        <div className="mx-auto max-w-6xl">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                <div><p className="text-xs uppercase tracking-[0.3em] text-white/35">Protected visual editor</p><h2 className="mt-2 text-4xl font-semibold">Homepage</h2><p className="mt-3 max-w-2xl text-sm text-white/45">Edit each homepage area independently. The tabs follow the same order visitors see on the page.</p></div>
                <div className="flex gap-2"><Link href="/admin/seo" className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/55 hover:text-white">SEO settings</Link><Link href="/" target="_blank" className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:text-white">Preview</Link></div>
            </div>

            <form action={updateHomepage}>
                <HomepageAdminTabs>
                    <div className="space-y-6">
                        <section className={`${section} grid gap-5 md:grid-cols-2`}><div className="md:col-span-2"><Heading eyebrow="01 / Hero" title="Opening message" description="Control the opening section, copy and actions." /><label className="flex items-center gap-3 text-sm text-white/70"><input type="checkbox" name="showHero" defaultChecked={content.showHero} className="size-4" /> Show Hero on homepage</label></div><label className="text-sm text-white/60 md:col-span-2">Intro<textarea name="intro" defaultValue={content.intro} rows={3} className={input} /></label><label className="text-sm text-white/60">Hero line 1<input name="lineOne" defaultValue={content.lineOne} className={input} /></label><div /><label className="text-sm text-white/60">Hero line 2 - before icon<input name="lineTwoPrefix" defaultValue={content.lineTwoPrefix} className={input} /></label><label className="text-sm text-white/60">Hero line 2 - after icon<input name="lineTwoSuffix" defaultValue={content.lineTwoSuffix} className={input} /></label><label className="text-sm text-white/60">Hero line 3 - before icon<input name="lineThreePrefix" defaultValue={content.lineThreePrefix} className={input} /></label><label className="text-sm text-white/60">Hero line 3 - after icon<input name="lineThreeSuffix" defaultValue={content.lineThreeSuffix} className={input} /></label><label className="text-sm text-white/60 md:col-span-2">Collaboration text<textarea name="collaboration" defaultValue={content.collaboration} rows={3} className={input} /></label></section>
                        <section className={`${section} grid gap-5 md:grid-cols-2`}><div className="md:col-span-2"><Heading eyebrow="Profile" title="Actions and identity card" description="Controls the hero actions and the compact public profile." /></div><label className="text-sm text-white/60">Workspace/project URL<input name="workspaceUrl" defaultValue={content.workspaceUrl} className={input} /></label><label className="text-sm text-white/60">Workspace tooltip<input name="workspaceTooltip" defaultValue={content.workspaceTooltip} className={input} /></label><label className="text-sm text-white/60">Assistant tooltip<input name="assistantTooltip" defaultValue={content.assistantTooltip} className={input} /></label><label className="text-sm text-white/60">Availability tab<input name="availabilityLabel" defaultValue={content.availabilityLabel} className={input} /></label><label className="text-sm text-white/60">Profile card name<input name="profileName" defaultValue={content.profileName} placeholder="Use site name" className={input} /></label><label className="text-sm text-white/60">Profile card title<input name="profileTitle" defaultValue={content.profileTitle} className={input} /></label><label className="text-sm text-white/60 md:col-span-2">Profile card description<textarea name="profileDescription" defaultValue={content.profileDescription} rows={4} className={input} /></label><div className="md:col-span-2"><MediaPicker value={content.profileImage} inputName="profileImage" label="Profile card image" /></div></section>
                        <ProfileSocialLinksEditor links={content.profileSocialLinks} />
                    </div>

                    <section className={`${section} grid gap-5 md:grid-cols-2`}><div className="md:col-span-2"><Heading eyebrow="02 / Ideas" title="Ideas made useful, visual and real" description="Introductory statement and the three aligned capability cards." /><label className="flex items-center gap-3 text-sm text-white/70"><input type="checkbox" name="showCapabilities" defaultChecked={content.showCapabilities} className="size-4" /> Show Ideas on homepage</label></div><label className="text-sm text-white/60">Eyebrow<input name="capabilitiesEyebrow" defaultValue={content.capabilitiesEyebrow} className={input} /></label><label className="text-sm text-white/60">Main heading<input name="capabilitiesTitle" defaultValue={content.capabilitiesTitle} className={input} /></label><label className="text-sm text-white/60 md:col-span-2">Introduction<textarea name="capabilitiesDescription" defaultValue={content.capabilitiesDescription} rows={3} className={input} /></label>{([1, 2, 3] as const).map((number) => { const prefix = number === 1 ? 'capabilityOne' : number === 2 ? 'capabilityTwo' : 'capabilityThree'; return <div key={prefix} className="rounded-xl border border-white/10 p-4 md:col-span-2"><p className="font-mono text-[9px] uppercase tracking-[0.18em] text-white/35">Card {String(number).padStart(2, '0')}</p><div className="mt-3 grid gap-4 md:grid-cols-2"><label className="text-sm text-white/60">Title<input name={`${prefix}Title`} defaultValue={content[`${prefix}Title`]} className={input} /></label><label className="text-sm text-white/60">Footer note<input name={`${prefix}Note`} defaultValue={content[`${prefix}Note`]} className={input} /></label><label className="text-sm text-white/60 md:col-span-2">Description<textarea name={`${prefix}Description`} defaultValue={content[`${prefix}Description`]} rows={2} className={input} /></label></div></div>; })}</section>

                    <section className={`${section} grid gap-5 md:grid-cols-2`}><div className="md:col-span-2"><Heading eyebrow="03 / Journal" title="Dynamic publications" description="The newest Journal content appears immediately after Ideas, so returning visitors see fresh information early." /><label className="flex items-center gap-3 text-sm text-white/70"><input type="checkbox" name="showBlogPosts" defaultChecked={content.showBlogPosts} className="size-4" /> Show Journal on homepage</label></div><label className="text-sm text-white/60">Section title<input name="homeBlogTitle" defaultValue={content.homeBlogTitle} className={input} /></label><label className="text-sm text-white/60">Posts to show<input type="number" min={1} max={5} name="homeBlogPostLimit" defaultValue={content.homeBlogPostLimit} className={input} /></label><label className="text-sm text-white/60 md:col-span-2">Section subtitle<textarea name="homeBlogSubtitle" defaultValue={content.homeBlogSubtitle} rows={2} className={input} /></label></section>

                    <section className={`${section} grid gap-5 md:grid-cols-2`}><div className="md:col-span-2"><Heading eyebrow="04 / Engineering" title="Engineering / CNC Lab" description="Copy, service list and action shown next to the animated toolpath preview." /><label className="flex items-center gap-3 text-sm text-white/70"><input type="checkbox" name="showEngineering" defaultChecked={content.showEngineering} className="size-4" /> Show Engineering on homepage</label></div><label className="text-sm text-white/60">Eyebrow<input name="engineeringEyebrow" defaultValue={content.engineeringEyebrow} className={input} /></label><label className="text-sm text-white/60">Heading<input name="engineeringTitle" defaultValue={content.engineeringTitle} className={input} /></label><label className="text-sm text-white/60 md:col-span-2">Description<textarea name="engineeringDescription" defaultValue={content.engineeringDescription} rows={3} className={input} /></label><label className="text-sm text-white/60 md:col-span-2">Services - one per line<textarea name="engineeringServices" defaultValue={content.engineeringServices} rows={7} className={`${input} font-mono`} /></label><label className="text-sm text-white/60">Button label<input name="engineeringButtonLabel" defaultValue={content.engineeringButtonLabel} className={input} /></label><label className="text-sm text-white/60">Button URL<input name="engineeringButtonUrl" defaultValue={content.engineeringButtonUrl} className={input} /></label><label className="text-sm text-white/60 md:col-span-2">Status label<input name="engineeringStatus" defaultValue={content.engineeringStatus} className={input} /></label></section>

                    <section className={`${section} grid gap-5 md:grid-cols-2`}><div className="md:col-span-2"><Heading eyebrow="05 / Homepage projects" title="Selected work / Case studies" description="Edit the section label, headline and description shown on the homepage. Published projects are managed in Projects and up to three appear here." /><label className="flex items-center gap-3 text-sm text-white/70"><input type="checkbox" name="showProjects" defaultChecked={content.showProjects} className="size-4" /> Show selected work on homepage</label></div><label className="text-sm text-white/60">Section label<input name="projectsEyebrow" defaultValue={content.projectsEyebrow} className={input} /></label><label className="text-sm text-white/60">Headline<input name="projectsStatement" defaultValue={content.projectsStatement} className={input} /></label><label className="text-sm text-white/60 md:col-span-2">Description<textarea name="projectsDescription" defaultValue={content.projectsDescription} rows={3} className={input} /></label><input type="hidden" name="homeProjectsTitle" value={content.homeProjectsTitle} /><input type="hidden" name="homeProjectsSubtitle" value={content.homeProjectsSubtitle} /><label className="text-sm text-white/60">Projects to show<input type="number" min={1} max={3} name="homeProjectLimit" defaultValue={Math.min(3, content.homeProjectLimit)} className={input} /></label><div className="flex items-end"><Link href="/admin/projects" className="rounded-xl border border-white/10 px-4 py-3 text-sm text-white/70 hover:text-white">Manage projects</Link></div>
                        <div className="md:col-span-2 grid gap-4 md:grid-cols-2 border-t border-white/10 pt-5">
                            <input type="hidden" name="homeProjectFeatureEdited" value="1" />
                            <label className="text-sm text-white/60 md:col-span-2">Featured project
                                <select name="homeFeaturedProjectSlug" defaultValue={content.projectFeature.slug} className={input}>
                                    <option value="">Automatic: newest completed project</option>
                                    {content.projectFeature.slug && !projectOptions.some(project => project.slug === content.projectFeature.slug)
                                        && <option value={content.projectFeature.slug}>Selected project is not publicly visible</option>}
                                    {projectOptions.map(project => <option key={project.slug} value={project.slug}>{project.title}</option>)}
                                </select>
                            </label>
                            <p className="text-xs text-white/50 md:col-span-2">Story fields are used only for the selected project. Add accurate, public details.</p>
                            {([
                                ['audienceEn', 'For whom (EN)'], ['audienceBg', 'For whom (BG)'],
                                ['problemEn', 'What it solves (EN)'], ['problemBg', 'What it solves (BG)'],
                                ['roleEn', 'My role (EN)'], ['roleBg', 'My role (BG)'],
                            ] as const).map(([field, label]) => <label key={field} className="text-sm text-white/60">{label}
                                <input name={`homeFeature${field}`} defaultValue={content.projectFeature[field]} maxLength={190} className={input} />
                            </label>)}
                            <label className="md:col-span-2 flex items-center gap-3 text-sm text-white/70"><input type="checkbox" name="homeProjectsProofEnabled" defaultChecked={content.projectFeature.proofEnabled} className="size-4" /> Link to the public GitHub technology section in Lab</label>
                        </div>
                    </section>

                    <section className={section}><Heading eyebrow="06 / Gallery" title="Visual archive" description="Shows up to four visible, safe images from Gallery. Titles, order and media are managed in Gallery." /><label className="flex items-center gap-3 text-sm text-white/70"><input type="checkbox" name="showGallery" defaultChecked={content.showGallery} className="size-4" /> Show Gallery on homepage</label><Link href="/admin/gallery" className="mt-5 inline-flex rounded-xl border border-white/10 px-4 py-3 text-sm text-white/70 hover:text-white">Manage gallery</Link></section>
                    <section className={section}><Heading eyebrow="07 / Services & Lab" title="Services & Lab" description="Controls the closing service and lab section." /><label className="flex items-center gap-3 text-sm text-white/70"><input type="checkbox" name="showServicesAndLab" defaultChecked={content.showServicesAndLab} className="size-4" /> Show Services & Lab on homepage</label></section>
                    <section className={`${section} grid gap-5 md:grid-cols-2`}>
                        <div className="md:col-span-2"><Heading eyebrow="Technical Practice" title="Google Reviews" description="Add either link to show a compact Google Reviews section below Technical Practice. Leave both blank to hide it. Visitors open reviews on Google; no ratings are copied to the homepage." /></div>
                        <label className="text-sm text-white/60">Google Business Profile or Maps reviews URL<input type="url" name="googleReviewsProfileUrl" maxLength={2048} defaultValue={content.googleReviews.profileUrl} className={input} /></label>
                        <label className="text-sm text-white/60">Google review request URL<input type="url" name="googleReviewsWriteUrl" maxLength={2048} defaultValue={content.googleReviews.writeUrl} className={input} /></label>
                    </section>

                    <section className={`${section} grid gap-5 md:grid-cols-2`}>
                        <div className="md:col-span-2">
                            <Heading eyebrow="About" title="About and partners" description="Closing homepage section with your portrait, a short introduction, and a contact link. Add only clients and partners you have permission to show." />
                            <input type="hidden" name="homepageAboutEdited" value="1" />
                            <label className="flex items-center gap-3 text-sm text-white/70"><input type="checkbox" name="aboutEnabled" defaultChecked={content.about.enabled} className="size-4" /> Show About on homepage</label>
                        </div>
                        <label className="text-sm text-white/60">Introduction in English<textarea name="aboutCopyEn" maxLength={440} defaultValue={content.about.copyEn} placeholder="Leave blank to use the default introduction." rows={3} className={input} /></label>
                        <label className="text-sm text-white/60">Introduction in Bulgarian<textarea name="aboutCopyBg" maxLength={440} defaultValue={content.about.copyBg} placeholder="Leave blank to use the default introduction." rows={3} className={input} /></label>
                        <label className="text-sm text-white/60">My Background in English<textarea name="aboutBackgroundEn" maxLength={440} defaultValue={content.about.backgroundEn} placeholder="Leave blank to use the default background." rows={4} className={input} /></label>
                        <label className="text-sm text-white/60">My Background in Bulgarian<textarea name="aboutBackgroundBg" maxLength={440} defaultValue={content.about.backgroundBg} placeholder="Leave blank to use the default background." rows={4} className={input} /></label>
                        <div className="md:col-span-2"><MediaPicker value={content.about.portrait} inputName="aboutPortrait" label="About portrait (optional, defaults to your profile photo)" /></div>
                        <div className="md:col-span-2"><p className="text-sm text-white/65">Enabled partner logos from the public Background page are reused here. Add a Partner entry below to add or override a logo for the homepage. Client entries are retained but are not shown here.</p></div>
                        {Array.from({ length: maxHomepagePartners }, (_, index) => {
                            const partner = content.about.partners[index];
                            return <fieldset key={index} className="grid gap-3 rounded-xl border border-white/10 p-4 md:col-span-2 md:grid-cols-2">
                                <legend className="px-2 text-sm text-white/70">Entry {index + 1}</legend>
                                <label className="text-sm text-white/60">Name<input name={`aboutPartnerName${index}`} maxLength={80} defaultValue={partner?.name ?? ''} className={input} /></label>
                                <label className="text-sm text-white/60">Relationship<select name={`aboutPartnerKind${index}`} defaultValue={partner?.kind ?? 'partner'} className={input}><option value="client">Client</option><option value="partner">Partner</option></select></label>
                                <label className="text-sm text-white/60">Project or website link<input name={`aboutPartnerHref${index}`} maxLength={1024} defaultValue={partner?.href ?? ''} placeholder="/projects/example or https://…" className={input} /></label>
                                <div><MediaPicker value={partner?.logo ?? ''} inputName={`aboutPartnerLogo${index}`} label="Approved logo (optional)" /></div>
                            </fieldset>;
                        })}
                    </section>
                </HomepageAdminTabs>
                <div className="sticky bottom-4 z-30 mt-6 flex justify-end rounded-2xl border border-white/10 bg-black/85 p-3 backdrop-blur"><button className="rounded-xl bg-white px-5 py-3 font-semibold text-black">Save homepage</button></div>
            </form>
        </div>
    );
}
