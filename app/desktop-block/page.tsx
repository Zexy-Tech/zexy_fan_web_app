/**
 * Desktop Block Page
 * 
 * Displayed to desktop users attempting to access mobile-only creator profiles.
 * Provides clear messaging that the content is only available on mobile devices.
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Smartphone } from '@/components/ui/icons';

export default function DesktopBlockPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_10%_0%,#00d0ff,transparent_45%),radial-gradient(circle_at_85%_90%,#00a2ff,transparent_40%),linear-gradient(135deg,#0a84ff,#0057ff_45%,#04218a)] flex items-center justify-center p-4">
      <Card className="max-w-md w-full border-0 shadow-2xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 size-16 rounded-full bg-gradient-to-br from-[#00c8ff] to-[#0057ff] flex items-center justify-center">
            <Smartphone className="size-8 text-white" />
          </div>
          <CardTitle className="text-lg">Mobile Only</CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-muted-foreground">
            This creator profile is optimized for mobile devices only.
          </p>
          <p className="text-muted-foreground">
            Please open this page on your smartphone or tablet to view the content.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
