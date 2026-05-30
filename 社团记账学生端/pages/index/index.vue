<template>
	<view class="auth-container">
		<!-- Animated background orbs -->
		<view class="orb orb-1"></view>
		<view class="orb orb-2"></view>
		<view class="orb orb-3"></view>

		<!-- Brand -->
		<view class="brand">
			<view class="brand-icon-wrap">
				<text class="brand-icon">🧾</text>
			</view>
			<text class="brand-title">社团经费管理</text>
			<text class="brand-sub">轻松管理社团收支</text>
		</view>

		<!-- Auth card -->
		<view class="auth-card">
			<!-- Tabs -->
			<view class="auth-tabs">
				<view class="auth-tab" :class="{ active: tab === 'login' }" @click="tab = 'login'">
					<text>登录</text>
					<view class="tab-indicator" v-if="tab === 'login'"></view>
				</view>
				<view class="auth-tab" :class="{ active: tab === 'register' }" @click="tab = 'register'">
					<text>注册</text>
					<view class="tab-indicator" v-if="tab === 'register'"></view>
				</view>
			</view>

			<!-- Login -->
			<view v-if="tab === 'login'" class="form-container">
				<view class="form-group" style="--d: 0">
					<label class="form-label">用户名</label>
					<view class="input-wrap">
						<text class="input-icon">👤</text>
						<input class="form-input" type="text" v-model="loginUsername" placeholder="请输入用户名" />
					</view>
				</view>
				<view class="form-group" style="--d: 1">
					<label class="form-label">密码</label>
					<view class="input-wrap">
						<text class="input-icon">🔒</text>
						<input class="form-input" type="password" v-model="loginPassword" placeholder="请输入密码" />
					</view>
				</view>
				<button class="btn btn-primary" style="--d: 2" @click="handleLogin">
					<text>登 录</text>
				</button>
				<view class="auth-footer" style="--d: 3">测试账号：leader/123 或 member/123</view>
			</view>

			<!-- Register -->
			<view v-else class="form-container">
				<view class="form-group" style="--d: 0">
					<label class="form-label">用户名</label>
					<view class="input-wrap">
						<text class="input-icon">👤</text>
						<input class="form-input" type="text" v-model="regUsername" placeholder="请输入用户名" />
					</view>
				</view>
				<view class="form-group" style="--d: 1">
					<label class="form-label">密码</label>
					<view class="input-wrap">
						<text class="input-icon">🔒</text>
						<input class="form-input" type="password" v-model="regPassword" placeholder="请输入密码" />
					</view>
				</view>
				<button class="btn btn-primary" style="--d: 2" @click="handleRegister">
					<text>注 册</text>
				</button>
			</view>
		</view>
	</view>
</template>

<script>
	import store from '@/utils/store'

	export default {
		data() {
			return {
				tab: 'login',
				loginUsername: '',
				loginPassword: '',
				regUsername: '',
				regPassword: '',
				logging: false
			}
		},
		onLoad() {
			this.checkLoginState()
		},
		methods: {
			checkLoginState() {
				try {
					const savedId = uni.getStorageSync('currentStudentId')
					if (savedId) {
						const hasMemberships = uni.getStorageSync('hasMemberships') === 'true'
						if (hasMemberships) {
							uni.redirectTo({ url: '/pages/main/main' })
						} else {
							uni.redirectTo({ url: '/pages/club/club' })
						}
					}
				} catch (e) {}
			},
			async handleLogin() {
				const username = this.loginUsername.trim()
				const password = this.loginPassword.trim()
				if (!username || !password) {
					uni.showToast({ title: '请输入用户名和密码', icon: 'none' })
					return
				}
				if (this.logging) return
				this.logging = true
				try {
					const co = store.getStudentCo()
					const res = await co.login(username, password)
					if (res.errCode !== 0 || !res.data) {
						uni.showToast({ title: res.errMsg || '用户名或密码错误', icon: 'none' })
						this.logging = false
						return
					}
					const student = res.data
					uni.setStorageSync('currentStudentId', student.id)
					await store.DB.loadAll(student.id)
					const myMems = store.DB.members().filter(m => m.userId === student.id && m.status !== 1)
						const memberships = myMems
					uni.setStorageSync('hasMemberships', memberships.length > 0 ? 'true' : 'false')
					this.navigateToApp({ id: student.id, memberships })
				} catch (e) {
					uni.showToast({ title: '网络错误，请重试', icon: 'none' })
				}
				this.logging = false
			},
			async handleRegister() {
				const username = this.regUsername.trim()
				const password = this.regPassword.trim()
				if (!username || !password) {
					uni.showToast({ title: '请输入用户名和密码', icon: 'none' })
					return
				}
				if (username.length < 2) {
					uni.showToast({ title: '用户名至少2个字符', icon: 'none' })
					return
				}
				if (this.logging) return
				this.logging = true
				try {
					const co = store.getStudentCo()
					const res = await co.register(username, password, username)
					if (res.errCode !== 0) {
						uni.showToast({ title: res.errMsg || '注册失败', icon: 'none' })
						this.logging = false
						return
					}
					const newStudent = res.data
					uni.setStorageSync('currentStudentId', newStudent.id)
					uni.setStorageSync('hasMemberships', 'false')
					uni.showToast({ title: '注册成功', icon: 'none' })
					this.navigateToApp({ id: newStudent.id, memberships: [] })
				} catch (e) {
					uni.showToast({ title: '网络错误，请重试', icon: 'none' })
				}
				this.logging = false
			},
			navigateToApp(user) {
				if (!user.memberships || user.memberships.length === 0) {
					uni.redirectTo({ url: '/pages/club/club' })
				} else {
					uni.redirectTo({ url: '/pages/main/main' })
				}
			},
		},
	}
</script>

<style>
	/* ===== BASE ===== */
	.auth-container {
		min-height: 100vh;
		background: #07070d;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0 24px;
		position: relative;
		overflow: hidden;
	}

	/* ===== ANIMATED ORBS ===== */
	.orb {
		position: absolute;
		border-radius: 50%;
		filter: blur(80px);
		opacity: 0.4;
		animation: orbFloat 8s ease-in-out infinite;
	}
	.orb-1 {
		width: 300px;
		height: 300px;
		background: #06d6a0;
		top: -80px;
		right: -100px;
		animation-delay: 0s;
	}
	.orb-2 {
		width: 250px;
		height: 250px;
		background: #2563eb;
		bottom: 20%;
		left: -120px;
		animation-delay: -3s;
	}
	.orb-3 {
		width: 200px;
		height: 200px;
		background: #f59e0b;
		bottom: -60px;
		right: 10%;
		animation-delay: -6s;
	}
	@keyframes orbFloat {
		0%, 100% { transform: translate(0, 0) scale(1); }
		33% { transform: translate(30px, -40px) scale(1.1); }
		66% { transform: translate(-20px, 20px) scale(0.9); }
	}

	/* ===== BRAND ===== */
	.brand {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: 80px;
		padding-bottom: 40px;
		position: relative;
		z-index: 1;
	}
	.brand-icon-wrap {
		width: 72px;
		height: 72px;
		border-radius: 20px;
		background: linear-gradient(135deg, rgba(6, 214, 160, 0.2), rgba(37, 99, 235, 0.2));
		border: 1px solid rgba(6, 214, 160, 0.3);
		display: flex;
		align-items: center;
		justify-content: center;
		animation: brandPulse 3s ease-in-out infinite;
		box-shadow: 0 0 60px rgba(6, 214, 160, 0.15);
	}
	.brand-icon {
		font-size: 34px;
	}
	@keyframes brandPulse {
		0%, 100% { box-shadow: 0 0 40px rgba(6, 214, 160, 0.1); transform: scale(1); }
		50% { box-shadow: 0 0 80px rgba(6, 214, 160, 0.25); transform: scale(1.05); }
	}
	.brand-title {
		font-size: 26px;
		font-weight: 800;
		color: #fff;
		margin-top: 16px;
		letter-spacing: 2px;
	}
	.brand-sub {
		font-size: 13px;
		color: rgba(255, 255, 255, 0.45);
		margin-top: 6px;
		letter-spacing: 1px;
	}

	/* ===== AUTH CARD ===== */
	.auth-card {
		width: 100%;
		background: rgba(255, 255, 255, 0.04);
		border-radius: 20px;
		padding: 24px;
		border: 1px solid rgba(255, 255, 255, 0.06);
		position: relative;
		z-index: 1;
		animation: cardIn 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: 0.2s;
	}
	@keyframes cardIn {
		from { opacity: 0; transform: translateY(24px) scale(0.96); }
		to { opacity: 1; transform: translateY(0) scale(1); }
	}

	/* ===== TABS ===== */
	.auth-tabs {
		display: flex;
		margin-bottom: 24px;
		background: rgba(255, 255, 255, 0.04);
		border-radius: 12px;
		padding: 4px;
		position: relative;
	}
	.auth-tab {
		flex: 1;
		text-align: center;
		padding: 10px 0;
		border-radius: 10px;
		font-size: 14px;
		font-weight: 600;
		color: rgba(255, 255, 255, 0.4);
		position: relative;
		transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);
	}
	.auth-tab.active {
		color: #fff;
		background: rgba(6, 214, 160, 0.15);
	}
	.tab-indicator {
		position: absolute;
		bottom: -1px;
		left: 50%;
		transform: translateX(-50%);
		width: 20px;
		height: 3px;
		background: #06d6a0;
		border-radius: 2px;
		animation: indicatorIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	@keyframes indicatorIn {
		from { width: 0; opacity: 0; }
		to { width: 24px; opacity: 1; }
	}

	/* ===== FORM CONTAINER ===== */
	.form-container {
		animation: formIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
	}
	@keyframes formIn {
		from { opacity: 0; transform: translateY(8px); }
		to { opacity: 1; transform: translateY(0); }
	}

	/* ===== FORM GROUP ===== */
	.form-group {
		margin-bottom: 20px;
		animation: fieldIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--d) * 0.08s + 0.1s);
	}
	@keyframes fieldIn {
		from { opacity: 0; transform: translateY(12px); }
		to { opacity: 1; transform: translateY(0); }
	}
	.form-label {
		display: block;
		font-size: 12px;
		font-weight: 600;
		color: rgba(255, 255, 255, 0.5);
		margin-bottom: 8px;
		letter-spacing: 0.5px;
		text-transform: uppercase;
	}
	.input-wrap {
		display: flex;
		align-items: center;
		background: rgba(255, 255, 255, 0.05);
		border: 1.5px solid rgba(255, 255, 255, 0.08);
		border-radius: 12px;
		padding: 0 14px;
		height: 48px;
		transition: all 0.3s ease;
	}
	.input-wrap:focus-within {
		border-color: rgba(6, 214, 160, 0.5);
		box-shadow: 0 0 0 4px rgba(6, 214, 160, 0.08);
		background: rgba(255, 255, 255, 0.07);
	}
	.input-icon {
		font-size: 16px;
		margin-right: 10px;
		opacity: 0.5;
	}
	.form-input {
		flex: 1;
		padding: 0;
		border: none;
		border-radius: 0;
		font-size: 15px;
		background: transparent;
		color: #fff;
		height: 48px;
		line-height: 48px;
		outline: none;
	}
	.form-input::placeholder {
		color: rgba(255, 255, 255, 0.25);
	}

	/* ===== BUTTON ===== */
	.btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		padding: 0;
		border: none;
		border-radius: 12px;
		font-size: 15px;
		font-weight: 700;
		height: 50px;
		letter-spacing: 2px;
		transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
		animation: fieldIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--d) * 0.08s + 0.1s);
		position: relative;
		overflow: hidden;
	}
	.btn:active {
		transform: scale(0.97);
	}
	.btn-primary {
		background: linear-gradient(135deg, #06d6a0, #059669);
		color: #fff;
		box-shadow: 0 4px 24px rgba(6, 214, 160, 0.3);
	}
	.btn-primary:active {
		box-shadow: 0 2px 12px rgba(6, 214, 160, 0.2);
	}

	/* ===== FOOTER ===== */
	.auth-footer {
		margin-top: 16px;
		text-align: center;
		font-size: 12px;
		color: rgba(255, 255, 255, 0.3);
		animation: fieldIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: calc(var(--d) * 0.08s + 0.1s);
		line-height: 1.6;
	}
</style>
