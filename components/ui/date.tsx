import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { CalendarDays } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from './icon';

type DateInputProps = {
  value: string;
  onChange: (nextValue: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
};

const DATE_REGEX = /^(\d{2})-(\d{2})-(\d{4})$/;

function formatDateToDmy(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear());
  return `${day}-${month}-${year}`;
}

function parseDmyToDate(value: string): Date {
  const match = value.match(DATE_REGEX);
  if (!match) {
    return new Date(2000, 0, 1);
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  return new Date(year, month - 1, day);
}

export function DateInput({
  value,
  onChange,
  placeholder = 'Select date',
  className,
  disabled,
}: DateInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [tempDate, setTempDate] = useState(() => parseDmyToDate(value));
  const insets = useSafeAreaInsets();

  const resolvedDate = useMemo(() => parseDmyToDate(value), [value]);

  const openPicker = () => {
    if (disabled) {
      return;
    }
    setTempDate(resolvedDate);
    setIsOpen(true);
  };

  const closePicker = () => {
    setIsOpen(false);
  };

  const handleAndroidChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (event.type === 'set' && selectedDate) {
      onChange(formatDateToDmy(selectedDate));
    }

    closePicker();
  };

  const applyIosDate = () => {
    onChange(formatDateToDmy(tempDate));
    closePicker();
  };

  return (
    <>
      <Pressable
        onPress={openPicker}
        disabled={disabled}
        className={cn(
          'border-input dark:bg-input/30 bg-background h-12 w-full flex-row items-center rounded-md border px-3 shadow-sm shadow-black/5 overflow-hidden',
          disabled && 'opacity-50',
          className
        )}>
        <View className="mr-2">
          <Icon as={CalendarDays} className="text-muted-foreground size-4" />
        </View>

        <Text className={cn('min-w-0 flex-1 text-sm', value ? 'text-foreground' : 'text-muted-foreground')}>
          {value || placeholder}
        </Text>
      </Pressable>

      {Platform.OS === 'android' && isOpen ? (
        <DateTimePicker
          mode="date"
          value={resolvedDate}
          onChange={handleAndroidChange}
          maximumDate={new Date()}
        />
      ) : null}

      {Platform.OS === 'ios' ? (
        <Modal visible={isOpen} animationType="slide" transparent onRequestClose={closePicker}>
          <View className="flex-1 justify-end bg-black/40">
            <View
              className="bg-background rounded-t-2xl px-4 pt-4 overflow-hidden"
              style={{ paddingBottom: insets.bottom + 16, maxHeight: '78%' }}>
              <View className="mb-4 flex-row items-center justify-between">
                <Button variant="ghost" onPress={closePicker}>
                  <Text>Cancel</Text>
                </Button>
                <Text className="text-base font-semibold">Select Date</Text>
                <Button onPress={applyIosDate}>
                  <Text>Done</Text>
                </Button>
              </View>

              <DateTimePicker
                mode="date"
                display="spinner"
                value={tempDate}
                onChange={(_event, selectedDate) => {
                  if (selectedDate) {
                    setTempDate(selectedDate);
                  }
                }}
                maximumDate={new Date()}
              />
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}