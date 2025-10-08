import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/integrations/supabase/adminClient';

export async function POST(req: NextRequest) {
  try {
    const { walletAddress, username, profilePictureUrl, worldcoinId } = await req.json();

    // 1. Check if user exists
    const { data: existingUser, error: findError } = await supabaseAdmin
      .from('user_profiles')
      .select('*')
      .eq('wallet_address', walletAddress)
      .single();

    let userId: string;

    if (!existingUser) {
      // 2. Create new Supabase user
      const syntheticEmail = `${walletAddress}@worldcoin.local`;
      const { data: newUser, error: createUserError } = await supabaseAdmin.auth.admin.createUser({
        email: syntheticEmail,
        email_confirm: true,
      });

      if (createUserError || !newUser?.user?.id) {
        throw new Error('Failed to create Supabase user');
      }
      userId = newUser.user.id;

      // Insert into user_profiles
      const { error: insertError } = await supabaseAdmin
        .from('user_profiles')
        .insert([{
          id: userId,
          wallet_address: walletAddress,
          username,
          profile_picture_url: profilePictureUrl,
          nullifier_hash: null,
          verification_level: 'orb',
          is_verified: false,
          is_seller: false,
          rating: null,
          created_time: new Date().toISOString(),
          updated_time: new Date().toISOString(),
        }]);

      if (insertError) {
        throw new Error('Failed to insert user profile');
      }
    } else {
      userId = existingUser.id;
    }

    // 3. Generate Supabase access token (JWT)
    const { data: tokenData, error: tokenError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: `${walletAddress}@worldcoin.local`,
    });

    if (tokenError || !tokenData?.access_token) {
      throw new Error('Failed to generate access token');
    }

    // 4. Return both tokens in response
    return NextResponse.json({
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token || '',
      userId
    }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
