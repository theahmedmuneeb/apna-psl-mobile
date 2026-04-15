import { Page } from '@/components/ui/page';
import { ScreenHeader } from '@/components/widgets/screen-header';
import { Text } from '@/components/ui/text';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { server } from '@/lib/server';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

type EnclosureCategoryGroup = {
  categoryId: string;
  categoryName: string;
  pricings: any[];
  sortPrice: number;
  enclosures: any[];
};

export default function EnclosuresScreen() {
  const router = useRouter();
  const { matchId, stadiumId } = useLocalSearchParams<{ matchId: string; stadiumId: string }>();

  const [data, setData] = useState<EnclosureCategoryGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      if (!matchId || !stadiumId) return;
      try {
        setLoading(true);
        setError(null);

        const [enclosuresRes, pricingRes, matchRes] = await Promise.all([
          server.get(`/enclosures?stadiumId=${stadiumId}`),
          server.get(`/pricing?matchId=${matchId}`),
          server.get(`/matches/${matchId}`),
        ]);

        if (!enclosuresRes.success) throw new Error('Error fetching enclosures');
        if (!pricingRes.success) throw new Error('Error fetching pricing');
        if (!matchRes.success) throw new Error('Error fetching match details');

        const enclosures = Array.isArray(enclosuresRes.data) ? enclosuresRes.data : [];
        const pricings = Array.isArray(pricingRes.data) ? pricingRes.data : [];
        const matchData = (matchRes.data || {}) as { enclosures?: any[] };
        const matchEnclosures = Array.isArray(matchData.enclosures) ? matchData.enclosures : [];

        const availableTicketsByEnclosureId = new Map<string, number>();
        matchEnclosures.forEach((enclosure: any) => {
          const key = String(enclosure.id || '');
          if (!key) return;
          const value = Number(enclosure.availableTickets);
          availableTicketsByEnclosureId.set(key, Number.isFinite(value) ? value : 0);
        });

        const pricingByCategory = new Map<string, any[]>();
        pricings.forEach((pricing: any) => {
          const key = String(pricing.enclosureCategoryId || '');
          if (!key) return;
          if (!pricingByCategory.has(key)) pricingByCategory.set(key, []);
          pricingByCategory.get(key)!.push(pricing);
        });

        const grouped = new Map<string, EnclosureCategoryGroup>();

        enclosures.forEach((enclosure: any) => {
          const categoryId = String(enclosure.enclosureCategoryId || '');
          if (!categoryId) return;

          const categoryPricings = pricingByCategory.get(categoryId) || [];
          if (categoryPricings.length === 0) return;

          if (!grouped.has(categoryId)) {
            const categoryName =
              categoryPricings[0]?.categoryName || enclosure.enclosureCategory?.name || 'General';

            const sortPrice = categoryPricings.reduce((maxPrice: number, item: any) => {
              const value = parseFloat(String(item.price));
              return Number.isFinite(value) ? Math.max(maxPrice, value) : maxPrice;
            }, 0);

            grouped.set(categoryId, {
              categoryId,
              categoryName,
              pricings: categoryPricings.sort((a: any, b: any) =>
                a.currency.localeCompare(b.currency)
              ),
              sortPrice,
              enclosures: [],
            });
          }

          grouped.get(categoryId)!.enclosures.push({
            ...enclosure,
            availableTickets: availableTicketsByEnclosureId.get(String(enclosure.id)) ?? 0,
          });
        });

        const filtered = Array.from(grouped.values())
          .map((category) => ({
            ...category,
            enclosures: category.enclosures.sort((a: any, b: any) =>
              String(a.name || '').localeCompare(String(b.name || ''))
            ),
          }))
          .sort((a, b) => a.sortPrice - b.sortPrice);

        setData(filtered);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    }

    void loadData();
  }, [matchId, stadiumId]);

  return (
    <Page edges={['top', 'bottom']} className="bg-background p-0">
      <ScreenHeader title="Select Enclosure" />

      <ScrollView className="flex-1 px-5 pt-6">
        <View className="mb-6">
          <Text variant="h3">Choose Your View</Text>
        </View>

        {loading ? (
          <View className="gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-2xl" />
            ))}
          </View>
        ) : null}

        {!loading && error ? (
          <View className="border-destructive/30 bg-destructive/5 mt-2 rounded-xl border p-4">
            <Text className="text-destructive text-sm font-medium">{error}</Text>
          </View>
        ) : null}

        {!loading && !error && data.length === 0 ? (
          <View className="border-border mt-2 rounded-xl border p-4">
            <Text className="text-sm font-medium">No Availability</Text>
            <Text className="text-muted-foreground mt-1 text-sm">
              No enclosures are currently priced and available for booking.
            </Text>
          </View>
        ) : null}

        {!loading && !error && data.length > 0 ? (
          <View className="gap-5 pb-10">
            {data.map((category) => {
              return (
                <View
                  key={category.categoryId}
                  className="bg-card border-border/60 overflow-hidden rounded-3xl border shadow-sm shadow-black/5">
                  <View className="bg-primary/5 border-border/60 border-b px-5 py-4">
                    <View className="gap-3">
                      <View className="flex-row items-center justify-between">
                        <Text className="text-sm font-black tracking-wide uppercase">
                          {category.categoryName}
                        </Text>
                        <View className="flex-row gap-1">
                          {category.pricings.map((pricing: any) => (
                            <Badge key={pricing.id} variant="outline" className="border-primary">
                              <Text variant="small" className="text-primary font-sans-semibold">
                                {parseFloat(pricing.price).toString()} {pricing.currency}
                              </Text>
                            </Badge>
                          ))}
                        </View>
                      </View>
                    </View>
                  </View>

                  <View className="gap-2 p-3">
                    {category.enclosures.map((enclosure: any, index: number) => (
                      <Pressable
                        key={enclosure.id}
                        onPress={() => {
                          router.push({
                            pathname: '/(main)/ticketing/seats' as any,
                            params: {
                              matchId,
                              enclosureId: enclosure.id,
                              enclosureCategoryId: category.categoryId,
                              enclosureName: enclosure.name,
                            },
                          });
                        }}
                        className="border-border/60 bg-background active:bg-accent/40 rounded-2xl border px-4 py-3.5">
                        <View className="flex-row items-center justify-between">
                          <View className="mr-3 flex-row items-center">
                            <View>
                              <Text className="font-sans-bold text-sm">{enclosure.name}</Text>
                              <Text className="text-muted-foreground mt-0.5 text-xs">
                                {enclosure.availableTickets} Tickets Left
                              </Text>
                            </View>
                          </View>

                          <Icon as={ChevronRight} className="text-muted-foreground/40 size-5" />
                        </View>
                      </Pressable>
                    ))}
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}
      </ScrollView>
    </Page>
  );
}
