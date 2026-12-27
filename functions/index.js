'use strict';
const {onRequest}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore}=require('firebase-admin/firestore');
const {handler}=require('./reset');
initializeApp();
exports.resetStaffPassword=onRequest({
  region:'asia-east1',maxInstances:2,timeoutSeconds:30,
  cors:['https://mrmj888.github.io'],invoker:'public'
},handler(getAuth(),getFirestore()));
