import { AuthPageLayout } from '@/components/auth/auth-page-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Snackbar } from '@/components/ui/snackbar';
import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/lib/auth';
import { getProfile } from '@/lib/server/profile/get-profile';
import { linkWallet } from '@/lib/server/wallet/linkWallet';
import { openWirefluidInBrowser } from '@/lib/wallet/metamask-mobile';
import { connectWalletConnectSession, signWirefluidMessage } from '@/lib/wallet/walletconnect';
import { useRouter } from 'expo-router';
import { ExternalLink, Wallet } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

export default function ConnectWalletScreen() {
  const router = useRouter();
  const { session, signOut, setProfileExists, refreshProfileGate } = useAuth();

  const token = session?.access_token ?? null;

  const [isLoading, setIsLoading] = useState(true);
  const [isOpeningWirefluid, setIsOpeningWirefluid] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isLinkingWallet, setIsLinkingWallet] = useState(false);
  const [connectedAddress, setConnectedAddress] = useState<string | null>(null);
  const [connectedChainId, setConnectedChainId] = useState<number | null>(null);
  const [signedMessage, setSignedMessage] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);
  const [walletStatus, setWalletStatus] = useState('Complete both steps to continue.');
  const [snackbar, setSnackbar] = useState<{
    visible: boolean;
    message: string;
    variant: 'default' | 'success' | 'destructive';
  }>({
    visible: false,
    message: '',
    variant: 'default',
  });

  useEffect(() => {
    let isMounted = true;

    const checkProfile = async () => {
      if (!token) {
        setSnackbar({
          visible: true,
          message: 'Session expired. Please login again.',
          variant: 'destructive',
        });
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const profile = await getProfile(token);

        if (!isMounted) {
          return;
        }

        if (!profile) {
          setProfileExists(false);
          router.replace('/(profile)/complete-profile');
          return;
        }

        if (!profile.team) {
          router.replace('/(profile)/select-team');
          return;
        }

        const hasWalletAddress =
          typeof profile.wallet === 'string' && profile.wallet.trim().length > 0;

        if (hasWalletAddress) {
          router.replace('/(main)/(tabs)/home');
          return;
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }

        const message = error instanceof Error ? error.message : 'Unable to load profile';
        setSnackbar({
          visible: true,
          message,
          variant: 'destructive',
        });
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void checkProfile();

    return () => {
      isMounted = false;
    };
  }, [router, setProfileExists, token]);

  const hasSignedWallet = useMemo(
    () => Boolean(connectedAddress && connectedChainId && signature && signedMessage),
    [connectedAddress, connectedChainId, signature, signedMessage]
  );

  const buildWirefluidMessage = (address: string) => {
    return [
      'Wirefluid verification for Apna PSL',
      `Address: ${address}`,
      `Issued At: ${new Date().toISOString()}`,
    ].join('\n');
  };

  const handleOpenWirefluid = async () => {
    setIsOpeningWirefluid(true);

    try {
      await openWirefluidInBrowser();
      setWalletStatus('Wirefluid opened in MetaMask. Complete request there, then connect wallet.');
      setSnackbar({
        visible: true,
        message: 'Wirefluid opened in MetaMask.',
        variant: 'default',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to open Wirefluid';
      setSnackbar({
        visible: true,
        message,
        variant: 'destructive',
      });
    } finally {
      setIsOpeningWirefluid(false);
    }
  };

  const handleConnectWallet = async () => {
    setIsConnecting(true);
    setSignature(null);
    setSignedMessage(null);

    try {
      const wallet = await connectWalletConnectSession();
      const message = buildWirefluidMessage(wallet.address);
      const signed = await signWirefluidMessage({
        topic: wallet.topic,
        address: wallet.address,
        chainId: wallet.chainId,
        message,
      });

      setConnectedAddress(wallet.address);
      setConnectedChainId(wallet.chainId);
      setSignedMessage(message);
      setSignature(signed);
      setWalletStatus('Wallet connected and signed with Wirefluid.');

      setSnackbar({
        visible: true,
        message: 'Wallet connected and signature captured.',
        variant: 'success',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Wallet connection failed';
      setConnectedAddress(null);
      setConnectedChainId(null);
      setSignedMessage(null);
      setSignature(null);
      setSnackbar({
        visible: true,
        message,
        variant: 'destructive',
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleContinue = async () => {
    if (!token) {
      setSnackbar({
        visible: true,
        message: 'Session expired. Please login again.',
        variant: 'destructive',
      });
      return;
    }

    if (!connectedAddress || !connectedChainId || !signedMessage || !signature) {
      setSnackbar({
        visible: true,
        message: 'Connect and sign your wallet first.',
        variant: 'destructive',
      });
      return;
    }

    setIsLinkingWallet(true);

    try {
      await linkWallet(token, {
        address: connectedAddress,
        chainId: connectedChainId,
        message: signedMessage,
        signature,
      });

      setSnackbar({
        visible: true,
        message: 'Wallet linked successfully.',
        variant: 'success',
      });
      refreshProfileGate();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to link wallet';
      setSnackbar({
        visible: true,
        message,
        variant: 'destructive',
      });
    } finally {
      setIsLinkingWallet(false);
    }
  };

  return (
    <AuthPageLayout
      title="Connect Wallet"
      showBackButton={false}>
      <ScrollView
        className="bg-background flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        scrollEventThrottle={16}
        alwaysBounceVertical={false}
        keyboardDismissMode="interactive">
        <View className="flex-1 px-5 pt-5 pb-5">
          <View className="flex-1 justify-between">
            {isLoading ? (
              <View className="flex-1 items-center justify-center py-6">
                <Spinner className="size-6" />
              </View>
            ) : (
              <>
                <View className="flex-1 items-center justify-center">
                  <View className="w-full max-w-sm gap-4">
                    <Card className="py-0">
                      <CardContent className="py-4">
                        <View className="gap-3">
                          <View className="flex-row items-start gap-3">
                            <View className="bg-primary mt-0.5 size-6 items-center justify-center rounded-full">
                              <Text className="text-primary-foreground text-xs font-sans-bold">1</Text>
                            </View>
                            <View className="flex-1">
                              <Text className="font-semibold">Authorize Wirefluid</Text>
                              <Text className="text-muted-foreground mt-1 text-xs">
                                Open Wirefluid in MetaMask and complete the request.
                              </Text>
                            </View>
                          </View>

                          <Button
                            onPress={handleOpenWirefluid}
                            variant="outline"
                            size="lg"
                            disabled={isOpeningWirefluid || isConnecting || isLinkingWallet}
                            className="h-11 w-full">
                            <View className="relative w-full flex-row items-center justify-center gap-2">
                              {isOpeningWirefluid ? (
                                <View className="absolute left-2">
                                  <Spinner className="size-4" />
                                </View>
                              ) : (
                                <Icon as={ExternalLink} className="size-4" />
                              )}
                              <Text className="font-semibold">Open In MetaMask</Text>
                            </View>
                          </Button>
                        </View>
                      </CardContent>
                    </Card>

                    <Card className="py-0">
                      <CardContent className="py-4">
                        <View className="gap-3">
                          <View className="flex-row items-start gap-3">
                            <View className="bg-primary mt-0.5 size-6 items-center justify-center rounded-full">
                              <Text className="text-primary-foreground text-xs font-sans-bold">2</Text>
                            </View>
                            <View className="flex-1">
                              <Text className="font-semibold">Connect Your Wallet</Text>
                              <Text className="text-muted-foreground mt-1 text-xs">
                                Connect via WalletConnect, then sign to verify ownership.
                              </Text>
                            </View>
                          </View>

                          <Button
                            onPress={handleConnectWallet}
                            variant="outline"
                            size="lg"
                            disabled={isOpeningWirefluid || isConnecting || isLinkingWallet}
                            className="h-11 w-full">
                            <View className="relative w-full flex-row items-center justify-center gap-2">
                              {isConnecting ? (
                                <View className="absolute left-2">
                                  <Spinner className="size-4" />
                                </View>
                              ) : (
                                <Icon as={Wallet} className="size-4" />
                              )}
                              <Text className="font-semibold">Connect and Sign</Text>
                            </View>
                          </Button>
                        </View>
                      </CardContent>
                    </Card>
                  </View>

                  {connectedAddress ? (
                    <Card className="mt-6 w-full max-w-sm py-0">
                      <CardContent className="py-4">
                        <View className="flex-1">
                          <Text className="text-muted-foreground text-xs">Connected Wallet</Text>
                          <Text className="text-foreground mt-1 font-semibold">
                            {connectedAddress}
                          </Text>
                          <Text className="text-muted-foreground mt-1 text-xs">
                            Chain ID: {connectedChainId ?? 'Unknown'}
                          </Text>
                          <Text className="text-green-600 mt-2 text-xs">{walletStatus}</Text>
                          {signature ? (
                            <Text className="text-muted-foreground mt-1 text-[10px]">
                              Signature: {signature.slice(0, 14)}...{signature.slice(-10)}
                            </Text>
                          ) : null}
                        </View>
                      </CardContent>
                    </Card>
                  ) : null}

                </View>

                <View className="mt-4 gap-3">
                  <Card className="py-0">
                    <CardContent className="py-4">
                      <View className="gap-3">
                        <View className="flex-row items-start gap-3">
                          <View className="bg-primary mt-0.5 size-6 items-center justify-center rounded-full">
                            <Text className="text-primary-foreground text-xs font-sans-bold">3</Text>
                          </View>
                          <View className="flex-1">
                            <Text className="font-semibold">Complete Wallet Setup</Text>
                            <Text className="text-muted-foreground mt-1 text-xs">
                              Link your verified wallet to finish onboarding.
                            </Text>
                          </View>
                        </View>

                        <Button
                          onPress={handleContinue}
                          size="lg"
                          disabled={isLoading || isOpeningWirefluid || isConnecting || isLinkingWallet || !hasSignedWallet}
                          className="h-11 w-full">
                          <View className="relative w-full flex-row items-center justify-center">
                            {isLinkingWallet ? (
                              <View className="absolute left-2">
                                <Spinner className="size-4" />
                              </View>
                            ) : null}
                            <Text className="text-primary-foreground font-semibold">
                              {isLinkingWallet ? 'Finalizing...' : 'Complete Setup'}
                            </Text>
                          </View>
                        </Button>
                      </View>
                    </CardContent>
                  </Card>

                  <Button variant="link" onPress={signOut} className="self-center">
                    <Text className="text-sm">Logout</Text>
                  </Button>
                </View>
              </>
            )}
          </View>
        </View>
      </ScrollView>

      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar((prev) => ({ ...prev, visible: false }))}
        message={snackbar.message}
        variant={snackbar.variant}
        duration={3500}
      />
    </AuthPageLayout>
  );
}
