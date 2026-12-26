import type { ProjectSortOption } from '@gmt/core';
import { Breadcrumbs } from '@gmt/ui';
import { useSearchParams } from 'react-router-dom';
import { ProjectsPortfolio } from '../components/projects/ProjectsPortfolio';
import { useSite } from '../context/SiteContext';
import { usePageMeta } from '../hooks/usePageMeta';

const VALID_SORTS: ProjectSortOption[] = ['order', 'newest', 'oldest', 'title'];

export default function ProjectsPage() {
  const { content, publishedProjects, projectCategories } = useSite();
  const [searchParams, setSearchParams] = useSearchParams();

  usePageMeta(
    `Portafolio de proyectos | ${content.company.shortName}`,
    content.company.seoDescription
  );

  const query = searchParams.get('q') ?? '';
  const selectedCategory = searchParams.get('cat') ?? 'Todos';
  const selectedSector = searchParams.get('sector') ?? 'Todos';
  const selectedTechnology = searchParams.get('tech') ?? 'Todas';
  const featuredOnly = searchParams.get('featured') === '1';
  const rawSort = searchParams.get('sort') as ProjectSortOption | null;
  const sort: ProjectSortOption = rawSort && VALID_SORTS.includes(rawSort) ? rawSort : 'order';

  const updateParam = (key: string, value: string, emptyValue: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === emptyValue) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const handleResetFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  return (
    <main>
      <ProjectsPortfolio
        projects={publishedProjects}
        categories={projectCategories}
        query={query}
        selectedCategory={selectedCategory}
        selectedSector={selectedSector}
        selectedTechnology={selectedTechnology}
        featuredOnly={featuredOnly}
        sort={sort}
        onChangeQuery={(v) => updateParam('q', v, '')}
        onChangeCategory={(v) => updateParam('cat', v, 'Todos')}
        onChangeSector={(v) => updateParam('sector', v, 'Todos')}
        onChangeTechnology={(v) => updateParam('tech', v, 'Todas')}
        onChangeFeaturedOnly={(v) => updateParam('featured', v ? '1' : '', '')}
        onChangeSort={(v) => updateParam('sort', v, 'order')}
        onResetFilters={handleResetFilters}
        headerSlot={
          <Breadcrumbs
            items={[
              { label: 'Inicio', to: '/' },
              { label: 'Proyectos' },
            ]}
          />
        }
      />
    </main>
  );
}
