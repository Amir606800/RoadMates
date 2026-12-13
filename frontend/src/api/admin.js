import { apiRequest } from './client.js'

export const getAdminOverview=(options)=>apiRequest('/admin/overview',options)
export const listAdminUsers=(filters={},options)=>apiRequest(`/admin/users?${new URLSearchParams(filters)}`,options)
export const setAdminUserActive=(id,active)=>apiRequest(`/admin/users/${encodeURIComponent(id)}`,{method:'PATCH',body:JSON.stringify({active})})
export const listAdminRides=(status='',limit=50,offset=0,options)=>apiRequest(`/admin/rides?${new URLSearchParams({status,limit,offset})}`,options)
export const cancelAdminRide=(id)=>apiRequest(`/admin/rides/${encodeURIComponent(id)}/cancel`,{method:'PATCH'})
