import { createClient } from '@supabase/supabase-js';

let supabase;

const getSupabase = () => {
  if (supabase) return supabase;

  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }

  supabase = createClient(url, anonKey);
  return supabase;
};

const throwIfError = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};

const mapProfile = (profile) => profile && ({
  id: profile.id,
  name: profile.full_name,
  email: profile.email,
  role: profile.role,
  city: profile.city,
  phone: profile.phone
});

const mapDonor = (donor) => ({
  id: donor.id,
  userId: donor.user_id,
  name: donor.name,
  city: donor.city,
  bloodGroup: donor.blood_group,
  lastDonationDate: donor.last_donation_date,
  isAvailable: donor.is_available,
  badges: donor.badges ?? [],
  donations: [],
  responseRate: donor.response_rate
});

const mapBatch = (batch) => ({
  id: batch.id,
  group: batch.blood_group,
  units: batch.units,
  collectionDate: batch.collected_on,
  expiresOn: batch.expires_on
});

const mapBank = (bank, batches) => ({
  id: bank.id,
  userId: bank.user_id,
  name: bank.name,
  address: bank.address,
  city: bank.city,
  lat: bank.lat,
  lng: bank.lng,
  phone: bank.phone,
  approved: bank.approved,
  batches: batches.map(mapBatch)
});

const mapRequest = (request, donorPhone = null, seekerContact = null) => ({
  id: request.id,
  seekerId: request.seeker_id,
  bloodGroup: request.blood_group,
  units: request.units,
  city: request.city,
  urgency: request.urgency,
  status: request.status,
  acceptedBy: request.accepted_by,
  targetType: donorPhone || (request.accepted_by && request.target_type !== 'bank')
    ? 'donor'
    : request.target_type,
  targetId: donorPhone || (request.accepted_by && request.target_type !== 'bank')
    ? request.accepted_by
    : request.target_id,
  createdAt: request.created_at,
  donorPhone,
  seekerName: seekerContact?.name ?? null,
  seekerPhone: seekerContact?.phone ?? null,
  seekerCity: seekerContact?.city ?? null,
  timeline: (request.request_timeline ?? [])
    .map((event) => ({
      id: event.id,
      status: event.status,
      time: event.created_at,
      message: event.message
    }))
    .sort((a, b) => new Date(a.time) - new Date(b.time))
});

const mapCamp = (camp, rsvps, rsvpCount = rsvps.length) => ({
  id: camp.id,
  bankId: camp.user_id,
  title: camp.title,
  date: camp.camp_date,
  place: camp.place,
  rsvpDonorIds: rsvps.map((rsvp) => rsvp.donor_id),
  rsvpCount
});

const mapNotification = (notification) => ({
  id: notification.id,
  userId: notification.user_id,
  message: notification.message,
  requestId: notification.request_id,
  read: notification.read,
  responseStatus: notification.response_status,
  createdAt: notification.created_at
});

const fetchAcceptedDonorPhone = async (requestId) => {
  const result = await getSupabase().rpc('get_accepted_donor_phone', {
    p_request_id: requestId
  });
  return throwIfError(result);
};

const fetchAcceptedSeekerContact = async (requestId) => {
  const result = await getSupabase().rpc('get_accepted_seeker_contact', {
    p_request_id: requestId
  });
  return throwIfError(result);
};

export const api = {
  // Auth
  login: async (email, password) => {
    const client = getSupabase();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password
    });
    if (error) throw new Error(error.message);
    return api.getProfile(data.user.id);
  },
  register: async (account) => {
    const { data, error } = await getSupabase().auth.signUp({
      email: account.email.trim().toLowerCase(),
      password: account.password,
      options: {
        data: {
          full_name: account.name.trim(),
          city: account.city.trim(),
          phone: account.phone.trim(),
          role: account.role,
          blood_group: account.bloodGroup,
          bank_name: account.bankName?.trim(),
          address: account.address?.trim()
        }
      }
    });
    if (error) throw new Error(error.message);
    const profile = data.session && data.user ? await api.getProfile(data.user.id) : null;
    return { profile, requiresEmailConfirmation: Boolean(data.user && !data.session) };
  },
  logout: async () => {
    const { error } = await getSupabase().auth.signOut();
    if (error) throw new Error(error.message);
  },
  getCurrentUser: async () => {
    const result = await getSupabase().auth.getSession();
    const session = throwIfError(result)?.session;
    return session?.user ? api.getProfile(session.user.id) : null;
  },
  subscribeAuthChanges: (callback) => {
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
      callback(session?.user?.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  },
  getProfile: async (userId) => {
    const result = await getSupabase()
      .from('profiles')
      .select('id, full_name, email, role, city, phone')
      .eq('id', userId)
      .single();
    return mapProfile(throwIfError(result));
  },

  // Profiles
  getUsers: async () => {
    const result = await getSupabase()
      .from('profiles')
      .select('id, full_name, email, role, city, phone')
      .order('full_name');
    return throwIfError(result).map(mapProfile);
  },
  getAdminAnalytics: async () => {
    const result = await getSupabase().rpc('get_admin_analytics');
    const analytics = throwIfError(result);
    return {
      stockByGroup: analytics.stock_by_group,
      requestStatus: analytics.request_status,
      requestsByMonth: analytics.requests_by_month,
      demandVsSupply: analytics.demand_vs_supply
    };
  },
  removeUser: async (userId) => {
    const result = await getSupabase().rpc('admin_remove_user', {
      p_user_id: userId
    });
    throwIfError(result);
  },

  // Donors
  getDonors: async () => {
    const result = await getSupabase()
      .from('donor_directory')
      .select('id, user_id, name, city, blood_group, last_donation_date, is_available, badges, response_rate')
      .order('name');
    return throwIfError(result).map(mapDonor);
  },
  updateDonor: async (userId, updates) => {
    const row = {};
    if ('bloodGroup' in updates) row.blood_group = updates.bloodGroup;
    if ('lastDonationDate' in updates) row.last_donation_date = updates.lastDonationDate;
    if ('isAvailable' in updates) row.is_available = updates.isAvailable;
    if ('badges' in updates) row.badges = updates.badges;

    const result = await getSupabase()
      .from('donors')
      .update(row)
      .eq('user_id', userId)
      .select('id')
      .single();
    throwIfError(result);
  },

  // Banks
  getBanks: async () => {
    const client = getSupabase();
    const bankResult = await client
      .from('bank_directory')
      .select('id, user_id, name, address, city, lat, lng, phone, approved')
      .order('name');
    const bankRows = throwIfError(bankResult);
    if (bankRows.length === 0) return [];

    const batchResult = await client
      .from('blood_batches')
      .select('id, bank_id, blood_group, units, collected_on, expires_on')
      .in('bank_id', bankRows.map((bank) => bank.id));
    const batches = throwIfError(batchResult);
    return bankRows.map((bank) => mapBank(
      bank,
      batches.filter((batch) => batch.bank_id === bank.id)
    ));
  },
  updateBank: async (userId, updates) => {
    const client = getSupabase();
    if ('approved' in updates) {
      const result = await client
        .from('blood_banks')
        .update({ approved: updates.approved })
        .eq('user_id', userId)
        .select('id')
        .single();
      throwIfError(result);
    }

    const newBatches = updates.batches?.filter((batch) => !batch.id) ?? [];
    if (newBatches.length) {
      const bankResult = await client
        .from('blood_banks')
        .select('id')
        .eq('user_id', userId)
        .single();
      const bank = throwIfError(bankResult);
      const result = await client.from('blood_batches').insert(newBatches.map((batch) => ({
        bank_id: bank.id,
        blood_group: batch.group,
        units: batch.units,
        collected_on: batch.collectionDate,
        expires_on: batch.expiresOn ?? new Date(
          new Date(batch.collectionDate).getTime() + 35 * 24 * 60 * 60 * 1000
        ).toISOString().slice(0, 10)
      })));
      throwIfError(result);
    }
  },

  // Requests
  getRequests: async () => {
    const client = getSupabase();
    const sessionResult = await client.auth.getSession();
    const session = throwIfError(sessionResult)?.session;
    if (!session?.user) return [];

    throwIfError(await client.rpc('expire_stale_requests'));
    const result = await client
      .from('requests')
      .select('*, request_timeline(id, status, message, created_at)')
      .order('created_at', { ascending: false });
    const requests = throwIfError(result);

    return Promise.all(requests.map(async (request) => {
      if (!['accepted', 'fulfilled'].includes(request.status)) {
        return mapRequest(request);
      }
      const [donorPhone, seekerContact] = await Promise.all([
        fetchAcceptedDonorPhone(request.id),
        fetchAcceptedSeekerContact(request.id)
      ]);
      return mapRequest(request, donorPhone, seekerContact);
    }));
  },
  createRequest: async (requestData) => {
    const result = await getSupabase().rpc('create_blood_request', {
      p_blood_group: requestData.bloodGroup,
      p_units: requestData.units,
      p_city: requestData.city,
      p_urgency: requestData.urgency,
      p_target_type: requestData.targetType,
      p_target_id: requestData.targetId ?? null
    });
    const request = throwIfError(result);
    return mapRequest(request);
  },
  updateRequest: async (id, updates) => {
    if (updates.status === 'accepted') {
      const result = await getSupabase().rpc('accept_blood_request', {
        p_request_id: id
      });
      return mapRequest(throwIfError(result));
    }
    if (updates.status === 'fulfilled') {
      const result = await getSupabase().rpc('complete_blood_request', {
        p_request_id: id
      });
      return mapRequest(throwIfError(result));
    }
    throw new Error(`Unsupported request status update: ${updates.status ?? 'none'}`);
  },

  // Camps
  getCamps: async () => {
    const client = getSupabase();
    const campsResult = await client
      .from('camp_directory')
      .select('id, user_id, title, camp_date, place, joined_count')
      .order('camp_date');
    const campRows = throwIfError(campsResult);
    if (campRows.length === 0) return [];

    const sessionResult = await client.auth.getSession();
    const session = throwIfError(sessionResult)?.session;
    const rsvps = session?.user
      ? throwIfError(await client
        .from('camp_rsvps')
        .select('camp_id, donor_id')
        .in('camp_id', campRows.map((camp) => camp.id)))
      : [];
    return campRows.map((camp) => mapCamp(
      camp,
      rsvps.filter((rsvp) => rsvp.camp_id === camp.id),
      camp.joined_count
    ));
  },
  createCamp: async (campData) => {
    const bankResult = await getSupabase()
      .from('blood_banks')
      .select('id')
      .eq('user_id', campData.bankId)
      .single();
    const bank = throwIfError(bankResult);
    const result = await getSupabase()
      .from('camps')
      .insert({
        bank_id: bank.id,
        title: campData.title,
        camp_date: campData.date,
        place: campData.place
      })
      .select('id, bank_id, title, camp_date, place')
      .single();
    const camp = throwIfError(result);
    return { id: camp.id, bankId: campData.bankId, title: camp.title, date: camp.camp_date, place: camp.place, rsvpDonorIds: [] };
  },
  rsvpCamp: async (campId, userId) => {
    const result = await getSupabase()
      .from('camp_rsvps')
      .upsert({ camp_id: campId, donor_id: userId }, { onConflict: 'camp_id,donor_id', ignoreDuplicates: true });
    throwIfError(result);
  },

  // Notifications
  getNotifications: async (userId) => {
    const client = getSupabase();
    const sessionResult = await client.auth.getSession();
    const session = throwIfError(sessionResult)?.session;
    if (!session?.user) return [];

    let query = client
      .from('notifications')
      .select('id, user_id, message, request_id, read, response_status, created_at')
      .order('created_at', { ascending: false });
    if (userId) query = query.eq('user_id', userId);
    const result = await query;
    return throwIfError(result).map(mapNotification);
  },
  markNotificationRead: async (id) => {
    const result = await getSupabase()
      .from('notifications')
      .update({ read: true })
      .eq('id', id)
      .select('id')
      .single();
    throwIfError(result);
  },
  clearNotifications: async (userId) => {
    const result = await getSupabase()
      .from('notifications')
      .update({ read: true })
      .eq('user_id', userId)
      .eq('read', false);
    throwIfError(result);
  },
  ignoreNotification: async (id) => {
    const result = await getSupabase().rpc('respond_to_notification', {
      p_notification_id: id,
      p_response: 'ignored'
    });
    return throwIfError(result);
  },
  ignoreRequest: async (requestId) => {
    const client = getSupabase();
    const sessionResult = await client.auth.getSession();
    const session = throwIfError(sessionResult)?.session;
    if (!session?.user) throw new Error('Sign in is required to ignore a request.');
    const notificationResult = await client
      .from('notifications')
      .select('id')
      .eq('request_id', requestId)
      .eq('user_id', session.user.id)
      .maybeSingle();
    const notification = throwIfError(notificationResult);
    if (!notification) throw new Error('No matching request notification was found.');
    return api.ignoreNotification(notification.id);
  },
  subscribeNotifications: (userId, callback, onError) => {
    const client = getSupabase();
    const channel = client
      .channel(`notifications:${userId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`
      }, (payload) => {
        if (payload.new) callback(mapNotification(payload.new));
      })
      .subscribe((status, error) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          onError?.(error ?? new Error(`Notification subscription failed: ${status}`));
        }
      });
    return () => client.removeChannel(channel);
  },
  subscribeCamps: (callback, onError) => {
    const client = getSupabase();
    const channel = client
      .channel('public-camps')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'camps'
      }, callback)
      .subscribe((status, subscriptionError) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          onError?.(subscriptionError ?? new Error(`Camp subscription failed: ${status}`));
        }
      });
      return () => client.removeChannel(channel);
  },
  subscribeRequests: (callback, onError) => {
    const client = getSupabase();
    const channel = client
      .channel('visible-requests')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'requests'
      }, callback)
      .subscribe((status, subscriptionError) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          onError?.(subscriptionError ?? new Error(`Request subscription failed: ${status}`));
        }
      });
    return () => client.removeChannel(channel);
  }
};
