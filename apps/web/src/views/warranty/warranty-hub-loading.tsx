import { Container } from "@/src/components/common/container";
import { Skeleton } from "@repo/ui/skeleton";

const skeletonClassName = "motion-reduce:animate-none";

export function WarrantyHubLoading() {
  return (
    <main aria-busy="true" className="min-h-screen bg-white">
      <div aria-hidden="true">
        <section className="flex min-h-72 items-center border-b border-ink-black bg-deep-black py-16 sm:min-h-96 sm:py-24">
          <Container className="max-w-300 space-y-5">
            <Skeleton
              className={`mx-auto h-9 w-[min(90%,42rem)] bg-white/15 sm:h-14 ${skeletonClassName}`}
            />
            <div className="mx-auto max-w-2xl space-y-3">
              <Skeleton
                className={`mx-auto h-4 w-full bg-white/10 ${skeletonClassName}`}
              />
              <Skeleton
                className={`mx-auto h-4 w-4/5 bg-white/10 ${skeletonClassName}`}
              />
            </div>
          </Container>
        </section>

        <section className="w-full py-16 lg:py-24">
          <Container className="space-y-12">
            <div className="mx-auto max-w-2xl space-y-3 text-center">
              <Skeleton
                className={`mx-auto h-10 w-3/5 sm:h-12 ${skeletonClassName}`}
              />
              <Skeleton className={`mx-auto h-4 w-full ${skeletonClassName}`} />
              <Skeleton className={`mx-auto h-4 w-4/5 ${skeletonClassName}`} />
              <Skeleton
                className={`mx-auto mt-4 h-0.75 w-20 bg-premium-red/35 ${skeletonClassName}`}
              />
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  className="flex min-h-64 flex-col justify-between space-y-5 rounded-md border border-border-gray bg-white p-6 shadow-xs sm:p-7"
                  key={index}
                >
                  <div className="flex items-center justify-between">
                    <Skeleton className={`size-12 ${skeletonClassName}`} />
                    <Skeleton className={`h-6 w-24 ${skeletonClassName}`} />
                  </div>
                  <div className="space-y-3">
                    <Skeleton className={`h-6 w-3/4 ${skeletonClassName}`} />
                    <Skeleton className={`h-4 w-full ${skeletonClassName}`} />
                    <Skeleton className={`h-4 w-5/6 ${skeletonClassName}`} />
                  </div>
                  <div className="flex items-center justify-between border-t border-border-gray pt-4">
                    <Skeleton className={`h-4 w-28 ${skeletonClassName}`} />
                    <Skeleton className={`size-4 ${skeletonClassName}`} />
                  </div>
                </div>
              ))}
            </div>
          </Container>
        </section>
      </div>
    </main>
  );
}
