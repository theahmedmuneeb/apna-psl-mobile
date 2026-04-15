import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { Picker } from '@react-native-picker/picker';
import { ChevronDown } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type SelectOption = {
  label: string;
  value: string;
};

type NativeSelectInputProps = {
  value: string;
  onChange: (nextValue: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  modalTitle?: string;
};

export function NativeSelectInput({
  value,
  onChange,
  options,
  placeholder = 'Select option',
  className,
  disabled,
  modalTitle = 'Select an option',
}: NativeSelectInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [tempValue, setTempValue] = useState(value || options[0]?.value || '');
  const insets = useSafeAreaInsets();

  const selectedLabel = useMemo(() => {
    const selectedOption = options.find((option) => option.value === value);
    return selectedOption?.label ?? '';
  }, [options, value]);

  const openPicker = () => {
    if (disabled || options.length === 0) {
      return;
    }

    setTempValue(value || options[0].value);
    setIsOpen(true);
  };

  const closePicker = () => {
    setIsOpen(false);
  };

  const applySelection = () => {
    onChange(tempValue);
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
        <Text
          className={cn(
            'min-w-0 flex-1 text-sm',
            selectedLabel ? 'text-foreground' : 'text-muted-foreground'
          )}>
          {selectedLabel || placeholder}
        </Text>
        <Icon as={ChevronDown} className="text-muted-foreground size-4" />
      </Pressable>

      <Modal visible={isOpen} animationType="slide" transparent onRequestClose={closePicker}>
        <View className="flex-1 justify-end bg-black/40">
          <View
            className="bg-background rounded-t-2xl px-4 pt-4 overflow-hidden"
            style={{ paddingBottom: insets.bottom + 16, maxHeight: '78%' }}>
            <View className="mb-3 flex-row items-center justify-between">
              <Button variant="ghost" onPress={closePicker}>
                <Text>Cancel</Text>
              </Button>
              <Text className="text-base font-semibold">{modalTitle}</Text>
              <Button onPress={applySelection}>
                <Text>Done</Text>
              </Button>
            </View>

            <View className="overflow-hidden rounded-md border border-zinc-200 dark:border-zinc-800">
              <Picker
                selectedValue={tempValue}
                onValueChange={(itemValue) => setTempValue(String(itemValue))}>
                {options.map((option) => (
                  <Picker.Item key={option.value} label={option.label} value={option.value} />
                ))}
              </Picker>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}