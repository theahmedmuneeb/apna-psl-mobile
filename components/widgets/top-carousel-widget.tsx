import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  useWindowDimensions,
  View,
  Image,
  Pressable,
} from 'react-native';

export type CarouselSlide = {
  id: string;
  title: string;
  subtitle?: string;
  image: string;
  tag?: string;
};

type TopCarouselWidgetProps = {
  slides: CarouselSlide[];
  onSlidePress?: (slide: CarouselSlide) => void;
};

export function TopCarouselWidget({ slides, onSlidePress }: TopCarouselWidgetProps) {
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const cardWidth = useMemo(() => Math.max(width - 40, 280), [width]);

  useEffect(() => {
    if (slides.length <= 1) {
      return;
    }

    const timer = setInterval(() => {
      setActiveIndex((previousIndex) => {
        const nextIndex = (previousIndex + 1) % slides.length;
        scrollViewRef.current?.scrollTo({
          x: nextIndex * cardWidth,
          y: 0,
          animated: true,
        });
        return nextIndex;
      });
    }, 5000);

    return () => {
      clearInterval(timer);
    };
  }, [cardWidth, slides.length]);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / cardWidth);
    setActiveIndex(Math.max(0, Math.min(index, slides.length - 1)));
  };

  return (
    <View>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={cardWidth}
        snapToAlignment="start"
        onMomentumScrollEnd={handleScrollEnd}
        className="-mx-5 px-5">
        {slides.map((slide) => (
          <Pressable key={slide.id} onPress={() => onSlidePress?.(slide)}>
            <Card className="mr-3 overflow-hidden border-none py-0" style={{ width: cardWidth }}>
              <Image source={{ uri: slide.image }} className="h-52 w-full" resizeMode="cover" />
              <View className="absolute inset-0 bg-black/35" />
              <View className="absolute bottom-0 left-0 right-0 px-5 pb-5 pt-8">
                {slide.tag ? (
                  <Badge variant="secondary" className="mb-2 self-start bg-white/90">
                    <Text className="text-[10px] font-semibold uppercase text-black">{slide.tag}</Text>
                  </Badge>
                ) : null}
                <Text className="text-xl font-semibold text-white">{slide.title}</Text>
                {slide.subtitle ? <Text className="mt-1 text-sm text-white/90">{slide.subtitle}</Text> : null}
              </View>
            </Card>
          </Pressable>
        ))}
      </ScrollView>

      <View className="mt-3 flex-row items-center justify-center gap-2">
        {slides.map((slide, index) => (
          <View
            key={slide.id}
            className={`h-1.5 rounded-full ${index === activeIndex ? 'w-6 bg-primary' : 'w-2 bg-muted-foreground/40'}`}
          />
        ))}
      </View>
    </View>
  );
}
